import { BadRequestException } from '@nestjs/common';

/**
 * 文件类型验证器
 */
export class FileTypeValidator {
  /**
   * 图片文件验证
   */
  static validateImage(file: Express.Multer.File) {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('只支持上传 JPEG、PNG、GIF、WebP 格式的图片');
    }
  }

  /**
   * 文档文件验证
   */
  static validateDocument(file: Express.Multer.File) {
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('只支持上传 PDF、Word、Excel 格式的文档');
    }
  }

  /**
   * 证书文件验证（图片或PDF）
   */
  static validateCertificate(file: Express.Multer.File) {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('只支持上传 JPEG、PNG、PDF、Word 格式的证书文件');
    }
  }

  /**
   * 自定义类型验证
   */
  static validateCustom(file: Express.Multer.File, allowedMimeTypes: string[], errorMessage: string) {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(errorMessage);
    }
  }
}

