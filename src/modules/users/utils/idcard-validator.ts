import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma';
import { UserType } from '../../prisma';

/**
 * 验证个人用户是否已上传身份证
 * @param prisma PrismaService 实例
 * @param userId 用户ID
 * @throws BadRequestException 如果用户是个人类型但未上传身份证
 */
export async function validateIdCardForSingleUser(
  prisma: PrismaService,
  userId: string,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      userType: true,
      idCardFront: true,
      idCardBack: true,
    },
  });

  if (!user) {
    throw new BadRequestException('用户不存在');
  }

  // 如果是个人用户，必须上传身份证
  if (user.userType === UserType.SINGLE) {
    if (!user.idCardFront || !user.idCardBack) {
      throw new BadRequestException(
        '根据社区管理规则，个人用户请先前往个人资料页面上传身份证进行实名认证',
      );
    }
  }
}

