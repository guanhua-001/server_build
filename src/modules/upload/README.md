# 文件上传服务 -  COS

## 环境变量配置

在 `.env` 文件中添加以下配置：

```env
#  COS 配置
# SecretId 和 SecretKey 可以在控制台获取
# https://console.cloud.tencent.com/cam/capi
COS_SECRET_ID="your-secret-id"
COS_SECRET_KEY="your-secret-key"

# 存储桶名称，格式：bucketname-appid
# 可以在 COS 控制台查看: https://console.cloud.tencent.com/cos5/bucket
COS_BUCKET="your-bucket-name-appid"

# 存储桶地域
# 可以在 COS 控制台指定存储桶的概览页查看
# 地域详情: https://cloud.tencent.com/document/product/436/6224
# 常用地域：
# - ap-beijing（北京）
# - ap-shanghai（上海）
# - ap-guangzhou（广州）
# - ap-chengdu（成都）
# - ap-nanjing（南京）
COS_REGION="ap-guangzhou"

# COS 访问域名（可选）
# 如果不配置，将自动使用默认域名：https://{bucket}.cos.{region}.myqcloud.com
# 如果配置了自定义域名或 CDN 加速域名，可以在这里设置
COS_DOMAIN="https://your-custom-domain.com"
```

## 使用方法

### 1. 在控制器中上传文件

```typescript
import { Controller, Post, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from '../upload/upload.service';

@Controller('example')
export class ExampleController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    // 上传到 COS 的 'images' 文件夹
    const result = await this.uploadService.uploadFile(file, 'images');
    
    return {
      message: '上传成功',
      url: result.url,
      key: result.key,
      size: result.size,
    };
  }
}
```

### 2. 在服务中使用

```typescript
import { Injectable } from '@nestjs/common';
import { UploadService } from '../upload/upload.service';

@Injectable()
export class ExampleService {
  constructor(private readonly uploadService: UploadService) {}

  async handleFileUpload(file: Express.Multer.File) {
    // 上传文件
    const result = await this.uploadService.uploadFile(file, 'documents');
    
    // 保存文件信息到数据库
    // ...
    
    return result;
  }
  
  async deleteOldFile(key: string) {
    // 删除旧文件
    await this.uploadService.deleteFile(key);
  }
}
```

## API 接口

### 1. 上传单个文件
```
POST /upload/single
Content-Type: multipart/form-data
Authorization: Bearer {token}

Body:
- file: 文件
- folder: 文件夹路径（可选，默认为 'uploads'）

Response:
{
  "message": "文件上传成功",
  "data": {
    "url": "https://bucket.cos.region.myqcloud.com/uploads/uuid.jpg",
    "key": "uploads/uuid.jpg",
    "size": 102400
  }
}
```

### 2. 上传多个文件
```
POST /upload/multiple
Content-Type: multipart/form-data
Authorization: Bearer {token}

Body:
- files: 文件数组（最多10个）
- folder: 文件夹路径（可选）

Response:
{
  "message": "成功上传 3 个文件",
  "data": [
    {
      "url": "https://...",
      "key": "uploads/uuid1.jpg",
      "size": 102400
    },
    ...
  ]
}
```

### 3. 删除单个文件
```
DELETE /upload/single
Authorization: Bearer {token}

Body:
{
  "key": "uploads/uuid.jpg"
}

Response:
{
  "message": "文件删除成功"
}
```

### 4. 批量删除文件
```
DELETE /upload/multiple
Authorization: Bearer {token}

Body:
{
  "keys": ["uploads/uuid1.jpg", "uploads/uuid2.jpg"]
}

Response:
{
  "message": "成功删除 2 个文件"
}
```

### 5. 获取临时访问URL
```
POST /upload/signed-url?expires=3600
Authorization: Bearer {token}

Body:
{
  "key": "uploads/uuid.jpg"
}

Response:
{
  "message": "获取临时URL成功",
  "data": {
    "url": "https://bucket.cos.region.myqcloud.com/uploads/uuid.jpg?sign=...",
    "expires": 3600
  }
}
```

## 服务方法

### uploadFile(file, folder)
上传单个文件到 COS

**参数：**
- `file`: Express.Multer.File - 上传的文件对象
- `folder`: string - 文件夹路径（默认：'uploads'）

**返回：**
```typescript
{
  url: string,   // 文件的完整访问URL
  key: string,   // COS中的文件Key
  size: number   // 文件大小（字节）
}
```

### uploadFiles(files, folder)
批量上传文件到 COS

**参数：**
- `files`: Express.Multer.File[] - 文件数组
- `folder`: string - 文件夹路径

**返回：**
同 uploadFile，返回数组

### deleteFile(key)
删除 COS 中的文件

**参数：**
- `key`: string - COS 中的文件Key

**返回：**
- `boolean` - 是否删除成功

### deleteFiles(keys)
批量删除文件

**参数：**
- `keys`: string[] - 文件Key数组

**返回：**
- `boolean` - 是否删除成功

### getSignedUrl(key, expires)
获取文件的临时访问URL（带签名）

**参数：**
- `key`: string - COS 中的文件Key
- `expires`: number - 过期时间（秒），默认3600

**返回：**
- `string` - 临时访问URL

### fileExists(key)
检查文件是否存在

**参数：**
- `key`: string - COS 中的文件Key

**返回：**
- `boolean` - 是否存在

## 注意事项

1. **文件大小限制**：默认单个文件最大 10MB，可在 `upload.controller.ts` 中修改 `limits.fileSize`

2. **文件类型限制**：目前未限制文件类型，可根据需要添加文件类型验证

3. **并发上传**：支持并发上传多个文件

4. **权限控制**：所有上传接口都需要 JWT 认证，确保安全性

5. **文件命名**：使用 UUID 生成唯一文件名，避免文件名冲突

6. **错误处理**：所有方法都包含完善的错误处理和日志记录

## 文件夹组织建议

```
uploads/           # 默认上传文件夹
├── images/        # 图片文件
├── documents/     # 文档文件
├── videos/        # 视频文件
├── avatars/       # 用户头像
├── certificates/  # 证书文件
└── others/        # 其他文件
```

