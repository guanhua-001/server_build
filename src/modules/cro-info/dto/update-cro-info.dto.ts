import { PartialType } from '@nestjs/swagger';
import { CreateCroInfoDto } from './create-cro-info.dto';

export class UpdateCroInfoDto extends PartialType(CreateCroInfoDto) {}
