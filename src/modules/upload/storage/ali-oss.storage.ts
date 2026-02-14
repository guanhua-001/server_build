import { Logger } from '@nestjs/common';
import { StorageProvider } from './storage.interface';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OSS = require('ali-oss');

/**
 * 阿里云 OSS 存储实现
 */
export class AliOssStorage implements StorageProvider {
  readonly providerName = '阿里云OSS';
  private readonly logger = new Logger(AliOssStorage.name);
  private readonly client: any;
  private readonly bucket: string;
  private readonly region: string;
  private readonly domain: string;

  constructor(config: {
    accessKeyId: string;
    accessKeySecret: string;
    bucket: string;
    region: string;
    domain?: string;
  }) {
    this.client = new OSS({
      region: config.region,
      accessKeyId: config.accessKeyId,
      accessKeySecret: config.accessKeySecret,
      bucket: config.bucket,
      // 启用V4签名
      authorizationV4: true,
    });
    this.bucket = config.bucket;
    this.region = config.region;
    this.domain =
      config.domain ||
      `https://${this.bucket}.${this.region}.aliyuncs.com`;

    this.logger.log(`阿里云OSS已初始化 | Bucket: ${this.bucket} | Region: ${this.region}`);
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    try {
      await this.client.put(key, body, {
        headers: {
          'Content-Type': contentType,
        },
      });
    } catch (err: any) {
      this.logger.error(`阿里云OSS上传失败: ${err.message}`);
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    try {
      await this.client.delete(key);
    } catch (err: any) {
      // 文件不存在时，阿里云 OSS delete 不会报错（幂等），无需特殊处理
      // 但如果是其他错误需要抛出
      if (err.status === 404 || err.code === 'NoSuchKey') {
        this.logger.warn(`文件不存在，视为删除成功: ${key}`);
        return;
      }
      this.logger.error(`阿里云OSS删除文件失败: ${err.message}`, err);
      throw err;
    }
  }

  async deleteMultipleObjects(
    keys: string[],
  ): Promise<{ errors?: Array<{ key: string; message: string }> }> {
    try {
      const result = await this.client.deleteMulti(keys, { quiet: false });
      // quiet: false 时，result.deleted 返回成功删除的列表
      // 如果有部分失败，阿里云 SDK 通常会在异常中报出
      return {};
    } catch (err: any) {
      this.logger.error(`阿里云OSS批量删除失败: ${err.message}`, err);
      throw err;
    }
  }

  async getSignedUrl(key: string, expires: number): Promise<string> {
    try {
      // ali-oss signatureUrl 方法，expires 单位为秒
      const url = this.client.signatureUrl(key, {
        expires,
        method: 'GET',
      });
      return url as string;
    } catch (err: any) {
      this.logger.error(`阿里云OSS获取签名URL失败: ${err.message}`);
      throw err;
    }
  }

  async getDownloadUrl(
    key: string,
    fileName: string,
    expires: number,
  ): Promise<string> {
    try {
      // RFC 5987 编码文件名，兼容中文等非 ASCII 字符
      const encodedFileName = encodeURIComponent(fileName).replace(
        /['()*]/g,
        (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
      );
      const disposition = `attachment; filename="${fileName}"; filename*=UTF-8''${encodedFileName}`;

      const url = this.client.signatureUrl(key, {
        expires,
        method: 'GET',
        response: {
          'content-disposition': disposition,
        },
      });
      return url as string;
    } catch (err: any) {
      this.logger.error(`阿里云OSS获取下载URL失败: ${err.message}`);
      throw err;
    }
  }

  async headObject(key: string): Promise<boolean> {
    try {
      await this.client.head(key);
      return true;
    } catch {
      return false;
    }
  }

  getPublicUrl(key: string): string {
    return `${this.domain}/${key}`;
  }
}

