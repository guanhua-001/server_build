import { Logger } from '@nestjs/common';
import { StorageProvider } from './storage.interface';

// eslint-disable-next-line @typescript-eslint/no-require-imports
import COS = require('cos-nodejs-sdk-v5');

/**
 * 腾讯云 COS 存储实现
 */
export class CosStorage implements StorageProvider {
  readonly providerName = '腾讯云COS';
  private readonly logger = new Logger(CosStorage.name);
  private readonly cos: COS;
  private readonly bucket: string;
  private readonly region: string;
  private readonly domain: string;

  constructor(config: {
    secretId: string;
    secretKey: string;
    bucket: string;
    region: string;
    domain?: string;
  }) {
    this.cos = new COS({
      SecretId: config.secretId,
      SecretKey: config.secretKey,
    });
    this.bucket = config.bucket;
    this.region = config.region;
    this.domain =
      config.domain ||
      `https://${this.bucket}.cos.${this.region}.myqcloud.com`;

    this.logger.log(`腾讯云COS已初始化 | Bucket: ${this.bucket} | Region: ${this.region}`);
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    await new Promise<COS.PutObjectResult>((resolve, reject) => {
      this.cos.putObject(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: key,
          Body: body,
          ContentType: contentType,
        },
        (err, data) => {
          if (err) {
            this.logger.error(`COS上传失败: ${err.message}`);
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(err);
          } else {
            resolve(data);
          }
        },
      );
    });
  }

  async deleteObject(key: string): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.cos.deleteObject(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: key,
        },
        (err) => {
          if (err) {
            // 文件不存在（NoSuchKey）时，视为删除成功（幂等性）
            if (err.statusCode === 404 || err.code === 'NoSuchKey') {
              this.logger.warn(`文件不存在，视为删除成功: ${key}`);
              resolve();
              return;
            }
            this.logger.error(`COS删除文件失败: ${err.message}`, err);
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(err);
          } else {
            resolve();
          }
        },
      );
    });
  }

  async deleteMultipleObjects(
    keys: string[],
  ): Promise<{ errors?: Array<{ key: string; message: string }> }> {
    return new Promise((resolve, reject) => {
      this.cos.deleteMultipleObject(
        {
          Bucket: this.bucket,
          Region: this.region,
          Objects: keys.map((key) => ({ Key: key })),
        },
        (err, data) => {
          if (err) {
            this.logger.error(`COS批量删除失败: ${err.message}`, err);
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(err);
          } else {
            const errors =
              data?.Error && Array.isArray(data.Error) && data.Error.length > 0
                ? data.Error.map((e: any) => ({
                    key: e.Key as string,
                    message: (e.Message || e.Code || '未知错误') as string,
                  }))
                : undefined;
            resolve({ errors });
          }
        },
      );
    });
  }

  async getSignedUrl(key: string, expires: number): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      this.cos.getObjectUrl(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: key,
          Sign: true,
          Expires: expires,
        },
        (err, data) => {
          if (err) {
            this.logger.error(`COS获取签名URL失败: ${err.message}`);
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(err);
          } else {
            resolve(data.Url);
          }
        },
      );
    });
  }

  async getDownloadUrl(
    key: string,
    fileName: string,
    expires: number,
  ): Promise<string> {
    // RFC 5987 编码文件名，兼容中文等非 ASCII 字符
    const encodedFileName = encodeURIComponent(fileName).replace(
      /['()*]/g,
      (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
    );
    const disposition = `attachment; filename="${fileName}"; filename*=UTF-8''${encodedFileName}`;

    return new Promise<string>((resolve, reject) => {
      this.cos.getObjectUrl(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: key,
          Sign: true,
          Expires: expires,
          Query: {
            'response-content-disposition': disposition,
          } as any,
        },
        (err, data) => {
          if (err) {
            this.logger.error(`COS获取下载URL失败: ${err.message}`);
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(err);
          } else {
            resolve(data.Url);
          }
        },
      );
    });
  }

  async headObject(key: string): Promise<boolean> {
    try {
      await new Promise<void>((resolve, reject) => {
        this.cos.headObject(
          {
            Bucket: this.bucket,
            Region: this.region,
            Key: key,
          },
          (err) => {
            if (err) {
              // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
              reject(err);
            } else {
              resolve();
            }
          },
        );
      });
      return true;
    } catch {
      return false;
    }
  }

  getPublicUrl(key: string): string {
    return `${this.domain}/${key}`;
  }
}

