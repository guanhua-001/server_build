/**
 * 统一对象存储接口
 * 支持腾讯云 COS 和 阿里云 OSS 的抽象层
 */
export interface StorageProvider {
  /** 存储提供商名称 */
  readonly providerName: string;

  /**
   * 上传文件
   * @param key  对象 Key（路径+文件名）
   * @param body 文件内容
   * @param contentType MIME 类型
   */
  putObject(key: string, body: Buffer, contentType: string): Promise<void>;

  /**
   * 删除单个文件
   * @param key 对象 Key
   * @throws 如果文件不存在，应视为成功（幂等）
   */
  deleteObject(key: string): Promise<void>;

  /**
   * 批量删除文件
   * @param keys 对象 Key 数组
   * @returns 部分失败时返回错误列表
   */
  deleteMultipleObjects(
    keys: string[],
  ): Promise<{ errors?: Array<{ key: string; message: string }> }>;

  /**
   * 获取带签名的临时访问 URL
   * @param key     对象 Key
   * @param expires 过期时间（秒）
   */
  getSignedUrl(key: string, expires: number): Promise<string>;

  /**
   * 获取强制下载 URL（带 Content-Disposition: attachment）
   * @param key      对象 Key
   * @param fileName 期望的下载文件名
   * @param expires  过期时间（秒）
   */
  getDownloadUrl(
    key: string,
    fileName: string,
    expires: number,
  ): Promise<string>;

  /**
   * 检查文件是否存在
   * @param key 对象 Key
   */
  headObject(key: string): Promise<boolean>;

  /**
   * 获取文件的永久访问 URL（不带签名）
   * @param key 对象 Key
   */
  getPublicUrl(key: string): string;
}

/** 支持的存储提供商类型 */
export type StorageProviderType = 'cos' | 'ali-oss';

