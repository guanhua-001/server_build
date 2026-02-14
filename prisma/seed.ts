import { PrismaClient, AdminRole } from '@prisma/client';
import path from 'path';
import dotenv from 'dotenv';
import * as bcrypt from 'bcryptjs';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import crypto from 'crypto';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set');
}

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

async function seedRegions() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const chinaDivision = require('china-division') as {
    provinces: Array<{ code: string; name: string }>;
    cities: Array<{ code: string; name: string; provinceCode: string }>;
    areas: Array<{
      code: string;
      name: string;
      provinceCode: string;
      cityCode: string;
    }>;
  };

  const provinces = chinaDivision.provinces || [];
  const cities = chinaDivision.cities || [];
  const areas = chinaDivision.areas || [];

  await prisma.region.deleteMany({});

  const provinceRows = provinces.map((p, idx) => ({
    id: crypto.randomUUID(),
    code: String(p.code),
    name: String(p.name),
    level: 'PROVINCE' as const,
    parentCode: null as string | null,
    sortOrder: idx,
    isActive: true,
  }));

  const cityRows = cities.map((c, idx) => ({
    id: crypto.randomUUID(),
    code: String(c.code),
    name: String(c.name),
    level: 'CITY' as const,
    parentCode: String(c.provinceCode),
    sortOrder: idx,
    isActive: true,
  }));

  const districtRows = areas.map((a, idx) => ({
    id: crypto.randomUUID(),
    code: String(a.code),
    name: String(a.name),
    level: 'DISTRICT' as const,
    parentCode: String(a.cityCode),
    sortOrder: idx,
    isActive: true,
  }));

  // 批量写入
  if (provinceRows.length) {
    await prisma.region.createMany({
      data: provinceRows,
      skipDuplicates: true,
    });
  }
  if (cityRows.length) {
    await prisma.region.createMany({ data: cityRows, skipDuplicates: true });
  }
  if (districtRows.length) {
    await prisma.region.createMany({
      data: districtRows,
      skipDuplicates: true,
    });
  }
}

async function main() {
  const hashedPassword = await bcrypt.hash('123456', 10);
  const roles = [
    { code: 'SUPER_ADMIN', name: '超级管理员' },
    { code: 'OPERATOR', name: '运营管理' },
    { code: 'CONTENT_OPERATOR', name: '内容运营' },
    { code: 'ANALYST', name: '数据分析员' },
  ];
  for (const r of roles) {
    await prisma.systemRole.upsert({
      where: { code: r.code },
      update: { name: r.name },
      create: r,
    });
  }
  const role = await prisma.systemRole.findUnique({
    where: { code: 'SUPER_ADMIN' },
  });
  // 创建或更新管理员用户（绑定 roleId）
  const existingAdmin = await prisma.adminUser.findUnique({
    where: { username: 'admin' },
  });
  let admin;
  if (existingAdmin) {
    admin = await prisma.adminUser.update({
      where: { id: existingAdmin.id },
      data: {
        role: AdminRole.SUPER_ADMIN,
        roleId: role?.id as string,
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        createdAt: true,
      },
    });
  } else {
    admin = await prisma.adminUser.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        name: 'Administrator',
        role: AdminRole.SUPER_ADMIN,
        roleId: role?.id as string,
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        createdAt: true,
      },
    });
  }

  if (role?.id) {
    await prisma.roleMenu.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });

    const allMenus = await prisma.systemMenu.findMany({ select: { id: true } });
    const allPermissions = await prisma.systemPermission.findMany({
      select: { id: true },
    });

    if (allMenus.length > 0) {
      await prisma.roleMenu.createMany({
        data: allMenus.map((m) => ({ roleId: role.id, menuId: m.id })),
        skipDuplicates: true,
      });
    }

    if (allPermissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: allPermissions.map((p) => ({
          roleId: role.id,
          permissionId: p.id,
        })),
        skipDuplicates: true,
      });
    }
  }

  // 省/市/区三级地区字典
  await seedRegions();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
