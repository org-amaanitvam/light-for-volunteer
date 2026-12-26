import { IsUUID } from 'class-validator';

export class TransferOwnershipDto {
  @IsUUID()
  newOwnerMembershipId: string;
}