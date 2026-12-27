import { Logger } from "@nestjs/common";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Usuario } from "../users/entities/usuario.entity";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { MailService } from "./mail.service";

const mockSendMail = jest.fn();

jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({ emails: { send: mockSendMail } })),
}));

describe("MailService", () => {
  let service: MailService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        RESEND_API_KEY: "re_test_only",
        MAIL_FROM: "noreply@rapidosur.cl",
        MAINTENANCE_MANAGER_EMAIL: "jefe@rapidosur.cl",
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSendMail.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: getRepositoryToken(Usuario), useValue: { findOne: jest.fn().mockResolvedValue(null), find: jest.fn().mockResolvedValue([]) } },
        MailService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("allows local development without claiming mail delivery", async () => {
    const config = { get: (key: string) => key === "NODE_ENV" ? "development" : undefined };
    const local = new MailService(config as ConfigService, service["usuarioRepository"]);
    await expect(local.sendMail("dev@example.test", "Local", "Test")).rejects.toThrow("RESEND_API_KEY");
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it("still requires the provider key in production", () => {
    const config = { get: (key: string) => key === "NODE_ENV" ? "production" : undefined };
    expect(() => new MailService(config as ConfigService, service["usuarioRepository"])).toThrow("RESEND_API_KEY");
  });

  describe("sendMail", () => {
    it("should send email successfully", async () => {
      mockSendMail.mockResolvedValue({ data: { id: "test-id" }, error: null });

      await service.sendMail(
        "user@test.com",
        "Test Subject",
        "<p>Test HTML</p>",
      );

      expect(mockSendMail).toHaveBeenCalledWith({
        from: "noreply@rapidosur.cl",
        to: ["user@test.com"],
        subject: "Test Subject",
        html: "<p>Test HTML</p>",
      });
    });

    it("propagates a provider rejection returned in the response", async () => {
      const error = new Error("Rejected");
      mockSendMail.mockResolvedValueOnce({ data: null, error });
      await expect(service.sendMail("user@test.com", "Subject", "HTML")).rejects.toBe(error);
    });

    it("should throw error if sendMail fails", async () => {
      mockSendMail.mockRejectedValue(new Error("Network error"));

      await expect(
        service.sendMail("user@test.com", "Subject", "HTML"),
      ).rejects.toThrow("Network error");
    });
  });

  describe("sendPreventiveAlerts", () => {
    it("should send preventive alerts email to manager", async () => {
      mockSendMail.mockResolvedValue({ data: { id: "test-id" }, error: null });

      const alerts = [
        {
          patente: "ABCD-12",
          modelo: "Mercedes Sprinter",
          razon: "1000 km antes del mantenimiento",
        },
        {
          patente: "EFGH-34",
          modelo: "Ford Transit",
          razon: "7 días antes del mantenimiento",
        },
      ];

      await service.sendPreventiveAlerts(alerts);

      expect(mockSendMail).toHaveBeenCalled();
      const callArgs = mockSendMail.mock.calls[0][0];

      expect(callArgs.to).toEqual(["jefe@rapidosur.cl"]);
      expect(callArgs.subject).toContain("Alerta");
      expect(callArgs.html).toContain("ABCD-12");
      expect(callArgs.html).toContain("Mercedes Sprinter");
      expect(callArgs.html).toContain("1000 km antes del mantenimiento");
    });

    it("logs missing recipients without delivering to an unintended address", async () => {
      const originalGet = mockConfigService.get;
      mockConfigService.get = jest.fn((key: string) => {
        if (key === "MAINTENANCE_MANAGER_EMAIL") return undefined;
        return originalGet(key);
      });

      const alerts = [
        {
          patente: "ABCD-12",
          modelo: "Mercedes",
          razon: "Test",
        },
      ];

      const log = jest.spyOn(Logger.prototype, "error").mockImplementation(() => {});
      try {
        await service.sendPreventiveAlerts(alerts);
        expect(mockSendMail).not.toHaveBeenCalled();
        expect(log).toHaveBeenCalledWith(expect.stringContaining("MAINTENANCE_MANAGER_EMAIL"));
      } finally {
        log.mockRestore();
        mockConfigService.get = originalGet;
      }
    });

    it("should handle empty alerts array", async () => {
      mockSendMail.mockResolvedValue({ data: { id: "test-id" }, error: null });

      await service.sendPreventiveAlerts([]);

      expect(mockSendMail).toHaveBeenCalled();
    });
  });

  describe("enviarAlertasPreventivas", () => {
    it("should send alerts using Alerta entities", async () => {
      mockSendMail.mockResolvedValue({ data: { id: "test-id" }, error: null });

      const alertas = [
        {
          id: 1,
          vehiculo: {
            id: 1,
            patente: "ABCD-12",
            marca: "Mercedes",
            modelo: "Sprinter",
          },
          tipo_alerta: "Kilometraje",
          mensaje: "Mantenimiento próximo",
          fecha_generacion: new Date(),
          email_enviado: false,
        },
      ] as any;

      await service.enviarAlertasPreventivas(alertas);

      expect(mockSendMail).toHaveBeenCalled();
      const callArgs = mockSendMail.mock.calls[0][0];

      expect(callArgs.html).toContain("ABCD-12");
      expect(callArgs.html).toContain("Mercedes");
      expect(callArgs.html).toContain("Sprinter");
    });
  });
});
