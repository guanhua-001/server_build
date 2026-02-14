import { PartialType } from '@nestjs/swagger';
import { CreateSmoInfoDto } from './create-smo-info.dto';

export class UpdateSmoInfoDto extends PartialType(CreateSmoInfoDto) {}

