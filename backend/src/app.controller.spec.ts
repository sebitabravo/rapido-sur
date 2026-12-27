import { DataSource } from "typeorm";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";

describe("AppController", () => {
  let appController: AppController;
  const query = jest.fn().mockResolvedValue([{ result: 1 }]);

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        NODE_ENV: "test",
        PORT: 3000,
      };
      return config[key] || defaultValue;
    }),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: DataSource, useValue: { isInitialized: true, options: { type: "postgres" }, query } },
        AppService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("getApiInfo", () => {
    it("should return API information", () => {
      const result = appController.getApiInfo();
      
      expect(result).toHaveProperty("name");
      expect(result).toHaveProperty("version");
      expect(result).toHaveProperty("endpoints");
      expect(result.status).toBe("operational");
    });
  });

  describe("healthCheck", () => {
    it("should return health status", async () => {
      const result = await appController.healthCheck();
      
      expect(result.status).toBe("OK");
      expect(result.timestamp).toBeDefined();
      expect(result.database).toBe("connected");
      expect(query).toHaveBeenCalledWith("SELECT 1");
    });

    it("reports a degraded service when the database is unreachable", async () => {
      query.mockRejectedValueOnce(new Error("offline"));
      await expect(appController.healthCheck()).resolves.toMatchObject({
        status: "DEGRADED",
        database: "disconnected",
      });
    });
  });
});
