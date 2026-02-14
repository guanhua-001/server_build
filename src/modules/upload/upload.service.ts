import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as path from 'path';
import { PrismaService } from '../prisma';
import {
  StorageProvider,
  StorageProviderType,
  CosStorage,
  AliOssStorage,
} from './storage';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly storage: StorageProvider;
  private readonly allowedFolderRoots: Set<string>;
  private readonly maxFileSizeBytes: number;
  private readonly maxImageSizeBytes: number;
  private readonly maxDocumentSizeBytes: number;

  private readonly imageMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
  ];

  private readonly documentMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
  ];

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    // ========== 根据环境变量选择存储提供商 ==========
    const providerType = (
      this.configService.get<string>('OSS_PROVIDER') || 'cos'
    ).toLowerCase() as StorageProviderType;

    this.storage = this.createStorageProvider(providerType);
    this.logger.log(`当前存储提供商: ${this.storage.providerName} (OSS_PROVIDER=${providerType})`);

    // ========== 上传规则（统一后端校验） ==========
    const rootsRaw =
      this.configService.get<string>('UPLOAD_ALLOWED_FOLDER_ROOTS') ||
      'uploads,images,documents,avatars,certificates';
    this.allowedFolderRoots = new Set(
      rootsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );

    const maxBytes = Number(
      this.configService.get<string>('UPLOAD_MAX_FILE_BYTES') ||
        10 * 1024 * 1024,
    );
    const maxImgBytes = Number(
      this.configService.get<string>('UPLOAD_IMAGE_MAX_FILE_BYTES') ||
        5 * 1024 * 1024,
    );
    const maxDocBytes = Number(
      this.configService.get<string>('UPLOAD_DOCUMENT_MAX_FILE_BYTES') ||
        10 * 1024 * 1024,
    );

    this.maxFileSizeBytes = Number.isFinite(maxBytes) ? maxBytes : 10 * 1024 * 1024;
    this.maxImageSizeBytes = Number.isFinite(maxImgBytes)
      ? maxImgBytes
      : 5 * 1024 * 1024;
    this.maxDocumentSizeBytes = Number.isFinite(maxDocBytes)
      ? maxDocBytes
      : 10 * 1024 * 1024;
  }

  /**
   * 根据类型创建对应的存储提供商实例
   */
  private createStorageProvider(type: StorageProviderType): StorageProvider {
    switch (type) {
      case 'cos': {
        const secretId = this.configService.get<string>('COS_SECRET_ID');
        const secretKey = this.configService.get<string>('COS_SECRET_KEY');
        const bucket = this.configService.get<string>('COS_BUCKET');
        const region = this.configService.get<string>('COS_REGION');
        const domain = this.configService.get<string>('COS_DOMAIN');

        if (!secretId || !secretKey || !bucket || !region) {
          throw new BadRequestException(
            '缺少腾讯云COS配置，请检查环境变量: COS_SECRET_ID, COS_SECRET_KEY, COS_BUCKET, COS_REGION',
          );
        }

        return new CosStorage({ secretId, secretKey, bucket, region, domain });
      }

      case 'ali-oss': {
        const accessKeyId = this.configService.get<string>('ALI_OSS_ACCESS_KEY_ID');
        const accessKeySecret = this.configService.get<string>('ALI_OSS_ACCESS_KEY_SECRET');
        const bucket = this.configService.get<string>('ALI_OSS_BUCKET');
        const region = this.configService.get<string>('ALI_OSS_REGION');
        const domain = this.configService.get<string>('ALI_OSS_DOMAIN');

        if (!accessKeyId || !accessKeySecret || !bucket || !region) {
          throw new BadRequestException(
            '缺少阿里云OSS配置，请检查环境变量: ALI_OSS_ACCESS_KEY_ID, ALI_OSS_ACCESS_KEY_SECRET, ALI_OSS_BUCKET, ALI_OSS_REGION',
          );
        }

        return new AliOssStorage({ accessKeyId, accessKeySecret, bucket, region, domain });
      }

      default:
        throw new BadRequestException(
          `不支持的存储提供商: ${type}（支持: cos, ali-oss）`,
        );
    }
  }

  /**
   * 规范化并校验 folder（防止路径穿越/非法字符），并限制根目录白名单
   *
   * 允许：
   * - images
   * - images/xxx
   * - certificates/cro/xxx
   *
   * 拒绝：
   * - ../
   * - 以 / 开头
   * - 含 : 之类的盘符路径
   * - 含反斜杠
   */
  private normalizeAndValidateFolder(folder?: string): string {
    const raw = (folder || 'uploads').trim();
    const normalized = raw.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+/, '').replace(/\/+$/, '');

    if (!normalized) {
      throw new BadRequestException('folder 不能为空');
    }
    if (normalized.includes('..') || normalized.includes(':')) {
      throw new BadRequestException('folder 非法（禁止路径穿越/盘符路径）');
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9/_-]*$/.test(normalized)) {
      throw new BadRequestException('folder 非法（仅允许字母/数字/下划线/中划线/斜杠）');
    }

    const root = normalized.split('/')[0];
    if (!this.allowedFolderRoots.has(root)) {
      throw new BadRequestException(
        `folder 不允许：${root}（允许根目录：${Array.from(this.allowedFolderRoots).join(', ')}）`,
      );
    }

    return normalized;
  }

  /**
   * 按 folder 根目录统一做类型/大小校验（前端仅负责选文件）
   */
  private validateFileByFolder(file: Express.Multer.File, folder: string) {
    const root = folder.split('/')[0];

    let maxBytes = this.maxFileSizeBytes;
    let allowedMimeTypes: string[] | null = null;

    if (root === 'images' || root === 'avatars') {
      maxBytes = this.maxImageSizeBytes;
      allowedMimeTypes = this.imageMimeTypes;
    } else if (root === 'documents') {
      maxBytes = this.maxDocumentSizeBytes;
      allowedMimeTypes = this.documentMimeTypes;
    } else if (root === 'certificates') {
      // 证书可能是图片或PDF/Word等，允许图片+文档
      maxBytes = this.maxFileSizeBytes;
      allowedMimeTypes = [...this.imageMimeTypes, ...this.documentMimeTypes];
    } else if (root === 'uploads') {
      // 通用 uploads 默认允许图片+文档（比完全放开更安全）
      maxBytes = this.maxFileSizeBytes;
      allowedMimeTypes = [...this.imageMimeTypes, ...this.documentMimeTypes];
    }

    if (typeof file.size === 'number' && file.size > maxBytes) {
      const mb = (maxBytes / 1024 / 1024).toFixed(0);
      throw new BadRequestException(`文件过大：最大允许 ${mb}MB`);
    }

    if (allowedMimeTypes && !allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `文件类型不支持：${file.mimetype || 'unknown'}（允许：${allowedMimeTypes.join(', ')}）`,
      );
    }
  }

  /**
   * 规范化并校验 Key（用于 delete / signed-url / exists）
   * - 禁止 .. 和盘符路径
   * - 根目录必须在白名单中
   */
  private normalizeAndValidateKey(key: string): string {
    const raw = (key || '').trim();
    const normalized = raw.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+/, '');
    if (!normalized) {
      throw new BadRequestException('key 不能为空');
    }
    if (normalized.includes('..') || normalized.includes(':')) {
      throw new BadRequestException('key 非法（禁止路径穿越/盘符路径）');
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9/_\-.]*$/.test(normalized)) {
      throw new BadRequestException('key 非法（仅允许字母/数字/下划线/中划线/点/斜杠）');
    }
    const root = normalized.split('/')[0];
    if (!this.allowedFolderRoots.has(root)) {
      throw new BadRequestException(
        `key 不允许：${root}（允许根目录：${Array.from(this.allowedFolderRoots).join(', ')}）`,
      );
    }
    return normalized;
  }

  /**
   * 修复文件名编码问题（处理中文文件名乱码）
   * Multer 在处理 multipart/form-data 时，如果文件名包含中文，可能会被错误编码
   * 这个方法尝试修复编码问题
   * 
   * 问题原因：
   * - 浏览器发送 multipart/form-data 时，文件名可能使用 UTF-8 编码
   * - Multer 默认使用 latin1 解析，导致中文文件名变成乱码
   * - 解决方法：将 latin1 字节重新解释为 UTF-8
   */
  private fixFileNameEncoding(originalName: string): string {
    if (!originalName) return originalName;

    try {
      // 方法1：尝试从 latin1 重新解释为 UTF-8（最常见的情况）
      // 如果文件名包含乱码字符（latin1 范围内的非 ASCII 字符），尝试修复
      const buffer = Buffer.from(originalName, 'latin1');
      const fixed = buffer.toString('utf8');
      
      // 检查修复后的字符串是否包含中文字符（更可能是正确的）
      const hasChinese = /[\u4e00-\u9fa5]/.test(fixed);
      const originalHasChinese = /[\u4e00-\u9fa5]/.test(originalName);
      
      // 如果修复后包含中文，而原始不包含，说明修复成功
      if (hasChinese && !originalHasChinese) {
        this.logger.debug(`文件名编码修复: "${originalName}" -> "${fixed}"`);
        return fixed;
      }
      
      // 方法2：如果原始名称看起来像乱码（包含连续的 latin1 非 ASCII 字符），也尝试修复
      const hasGarbledPattern = /[\u0080-\u00FF]{2,}/.test(originalName);
      if (hasGarbledPattern && !originalHasChinese && fixed !== originalName) {
        this.logger.debug(`文件名编码修复（乱码模式）: "${originalName}" -> "${fixed}"`);
        return fixed;
      }
      
      return originalName;
    } catch (error) {
      // 如果修复失败，返回原始名称
      this.logger.warn(`文件名编码修复失败: ${error instanceof Error ? error.message : String(error)}`);
      return originalName;
    }
  }

  /**
   * 上传单个文件
   * @param file Express.Multer.File 对象
   * @param folder 文件夹路径，如 'images', 'documents'
   * @param useSignedUrl 是否返回带签名的临时URL，默认true
   * @param urlExpires 签名URL过期时间（秒），默认7天
   * @returns 返回文件的完整访问URL和Key
   */
  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads',
    useSignedUrl: boolean = true,
    urlExpires: number = 7 * 24 * 3600, // 默认7天
  ): Promise<{
    url: string;
    key: string;
    size: number;
    originalName: string;
    expires?: number;
    expiresTime?: string;
  }> {
    try {
      const safeFolder = this.normalizeAndValidateFolder(folder);
      this.validateFileByFolder(file, safeFolder);

      // 修复文件名编码问题
      const fixedOriginalName = this.fixFileNameEncoding(file.originalname);

      // 生成唯一的文件名
      const ext = path.extname(fixedOriginalName);
      const filename = `${randomUUID()}${ext}`;
      const key = `${safeFolder}/${filename}`;

      // 通过统一接口上传文件
      await this.storage.putObject(key, file.buffer, file.mimetype);

      this.logger.log(`文件上传成功: ${key} (${this.storage.providerName})`);

      // 如果需要带签名的URL，生成临时访问URL
      if (useSignedUrl) {
        const signedUrl = await this.storage.getSignedUrl(key, urlExpires);
        const expiresTime = new Date(Date.now() + urlExpires * 1000).toISOString();

        // 落库：保存原始文件名（含中文）等元信息，不影响上传主流程
        try {
          await (this.prisma as any).uploadedFile.create({
            data: {
              key,
              url: signedUrl,
              originalName: fixedOriginalName,
              mimeType: file.mimetype,
              size: typeof file.size === 'number' ? file.size : undefined,
            },
          });
        } catch {
          // ignore
        }

        return {
          url: signedUrl,
          key: key,
          size: file.size,
          originalName: fixedOriginalName,
          expires: urlExpires,
          expiresTime: expiresTime,
        };
      } else {
        // 返回永久URL
        const url = this.storage.getPublicUrl(key);

        try {
          await (this.prisma as any).uploadedFile.create({
            data: {
              key,
              url,
              originalName: fixedOriginalName,
              mimeType: file.mimetype,
              size: typeof file.size === 'number' ? file.size : undefined,
            },
          });
        } catch {
          // ignore
        }

        return {
          url,
          key: key,
          size: file.size,
          originalName: fixedOriginalName,
        };
      }
    } catch (error: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this.logger.error(`文件上传异常: ${error.message}`);
      throw error;
    }
  }

  /**
   * 上传多个文件
   * @param files Express.Multer.File 数组
   * @param folder 文件夹路径
   * @param useSignedUrl 是否返回带签名的临时URL，默认true
   * @param urlExpires 签名URL过期时间（秒），默认7天
   * @returns 返回所有文件的信息数组
   */
  async uploadFiles(
    files: Express.Multer.File[],
    folder: string = 'uploads',
    useSignedUrl: boolean = true,
    urlExpires: number = 7 * 24 * 3600,
  ): Promise<
    Array<{
      url: string;
      key: string;
      size: number;
      originalName: string;
      expires?: number;
      expiresTime?: string;
    }>
  > {
    const uploadPromises = files.map((file) =>
      this.uploadFile(file, folder, useSignedUrl, urlExpires),
    );
    return Promise.all(uploadPromises);
  }

  /**
   * 删除文件
   * @param key 文件Key
   * @returns 删除结果，如果文件不存在也返回 true（幂等性）
   * @throws BadRequestException 如果删除失败且不是文件不存在的情况
   */
  async deleteFile(key: string): Promise<boolean> {
    try {
      const safeKey = this.normalizeAndValidateKey(key);
      await this.storage.deleteObject(safeKey);

      this.logger.log(`文件删除成功: ${safeKey}`);

      // best-effort：同步删除上传记录
      try {
        await (this.prisma as any).uploadedFile.delete({ where: { key: safeKey } }).catch(() => {
          // 记录不存在也忽略
        });
      } catch {
        // ignore
      }

      return true;
    } catch (error: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const errorMessage = error?.message || '未知错误';
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const errorCode = error?.code || error?.Code || '';
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const statusCode = error?.statusCode || error?.status || '';
      
      this.logger.error(`文件删除异常: ${errorMessage}`, {
        key,
        errorCode,
        statusCode,
        error,
      });
      
      // 抛出包含详细信息的异常
      throw new BadRequestException(
        `文件删除失败: ${errorMessage}${errorCode ? ` (${errorCode})` : ''}${statusCode ? ` [${statusCode}]` : ''}`,
      );
    }
  }

  /**
   * 批量删除文件
   * @param keys 文件Key数组
   * @returns 删除结果
   */
  async deleteFiles(keys: string[]): Promise<boolean> {
    try {
      const safeKeys = keys.map((k) => this.normalizeAndValidateKey(k));
      const result = await this.storage.deleteMultipleObjects(safeKeys);

      if (result.errors && result.errors.length > 0) {
        const errorMessages = result.errors
          .map((e) => `${e.key}: ${e.message}`)
          .join('; ');
                this.logger.warn(`批量删除部分失败: ${errorMessages}`);
            }

      this.logger.log(`批量删除文件成功，数量: ${safeKeys.length}`);

      // best-effort：同步删除上传记录
      try {
        await Promise.all(
          safeKeys.map((key) =>
            (this.prisma as any).uploadedFile.delete({ where: { key } }).catch(() => {
              // ignore
            }),
          ),
        );
      } catch {
        // ignore
      }

      return true;
    } catch (error: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const errorMessage = error?.message || '未知错误';
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const errorCode = error?.code || error?.Code || '';
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const statusCode = error?.statusCode || error?.status || '';
      
      this.logger.error(`批量删除文件异常: ${errorMessage}`, {
        keys,
        errorCode,
        statusCode,
        error,
      });
      
      // 抛出包含详细信息的异常
      throw new BadRequestException(
        `批量删除文件失败: ${errorMessage}${errorCode ? ` (${errorCode})` : ''}${statusCode ? ` [${statusCode}]` : ''}`,
      );
    }
  }

  /**
   * 获取文件的临时访问URL（带签名）
   * @param key 文件Key
   * @param expires 过期时间（秒），默认1小时
   * @returns 临时访问URL
   */
  async getSignedUrl(key: string, expires: number = 3600): Promise<string> {
    try {
      const safeKey = this.normalizeAndValidateKey(key);
      return await this.storage.getSignedUrl(safeKey, expires);
    } catch (error: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this.logger.error(`获取签名URL异常: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取文件下载URL（带签名 + Content-Disposition: attachment）
   * 浏览器打开此URL会强制下载，且使用指定的文件名
   * @param key 文件 Key
   * @param fileName 期望的下载文件名（支持中文）
   * @param expires 过期时间（秒），默认1小时
   * @returns 带强制下载头的签名URL
   */
  async getDownloadUrl(
    key: string,
    fileName: string,
    expires: number = 3600,
  ): Promise<string> {
    try {
      const safeKey = this.normalizeAndValidateKey(key);
      return await this.storage.getDownloadUrl(safeKey, fileName, expires);
    } catch (error: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this.logger.error(`获取下载URL异常: ${error.message}`);
      throw error;
    }
  }

  /**
   * 检查文件是否存在
   * @param key 文件Key
   * @returns 是否存在
   */
  async fileExists(key: string): Promise<boolean> {
    try {
      const safeKey = this.normalizeAndValidateKey(key);
      return await this.storage.headObject(safeKey);
    } catch {
      return false;
    }
  }
}
