import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { extname } from 'path';

import {
  DeleteObjectDto,
  PresignDownloadDto,
  PresignUploadDto,
  StoragePurpose,
} from '../../dtos/storage/storage.dto';
import type { JwtAccessPayload } from '../auth/interfaces/jwt-payload.interface';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly uploadUrlExpiresIn = 300;
  private readonly downloadUrlExpiresIn = 300;

  constructor(private readonly configService: ConfigService) {
const region = this.configService.getOrThrow<string>('storage.region');
const endpoint = this.configService.getOrThrow<string>('storage.endpoint');

this.bucket = this.configService.getOrThrow<string>('storage.bucket');

this.s3 = new S3Client({
region,
endpoint,
forcePathStyle: true,
credentials: {
accessKeyId: this.configService.getOrThrow<string>('storage.accessKeyId'),
secretAccessKey: this.configService.getOrThrow<string>('storage.secretAccessKey'),
},
});
}

  getProviderName(): string {
return this.configService.get<string>('storage.provider') ?? 'r2';
  }

  async createOrganisationDocumentDownloadUrl(
user: JwtAccessPayload,
key: string,
uploadedByUserId: string,
  ) {
if (user.role !== 'organisation' && user.role !== 'admin') {
  throw new ForbiddenException(
    'Only organisation members and admins can access verification documents',
  );
}

const ownerPrefix = `verification-documents/${uploadedByUserId}/`;
if (!key.startsWith(ownerPrefix)) {
  throw new ForbiddenException('Document storage reference is invalid');
}

const command = new GetObjectCommand({
  Bucket: this.bucket,
  Key: key,
});
const downloadUrl = await getSignedUrl(this.s3, command, {
  expiresIn: this.downloadUrlExpiresIn,
});

return {
  downloadUrl,
  expiresIn: this.downloadUrlExpiresIn,
};
  }

  async deleteOrganisationDocumentObject(
user: JwtAccessPayload,
key: string,
uploadedByUserId: string,
  ): Promise<void> {
if (user.role !== 'organisation' && user.role !== 'admin') {
  throw new ForbiddenException(
    'Only organisation members and admins can manage verification documents',
  );
}

if (!key.startsWith(`verification-documents/${uploadedByUserId}/`)) {
  throw new ForbiddenException('Document storage reference is invalid');
}

await this.s3.send(
  new DeleteObjectCommand({
    Bucket: this.bucket,
    Key: key,
  }),
);
  }


  async createUploadUrl(
    user: JwtAccessPayload,
    dto: PresignUploadDto,
  ) {
    this.validatePurposeForRole(user, dto.purpose);
    this.validateFile(dto);

    const extension = this.getExtension(dto.fileName, dto.contentType);
    const key = this.buildKey(user, dto.purpose, extension);

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: dto.contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, {
      expiresIn: this.uploadUrlExpiresIn,
    });

    return {
      uploadUrl,
      key,
      expiresIn: this.uploadUrlExpiresIn,
      contentType: dto.contentType,
    };
  }

  async createDownloadUrl(
    user: JwtAccessPayload,
    dto: PresignDownloadDto,
  ) {
    this.assertKeyAccess(user, dto.key, 'download');

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: dto.key,
    });

    const downloadUrl = await getSignedUrl(this.s3, command, {
      expiresIn: this.downloadUrlExpiresIn,
    });

    return {
      downloadUrl,
      expiresIn: this.downloadUrlExpiresIn,
      key: dto.key,
    };
  }

  async deleteObject(
    user: JwtAccessPayload,
    dto: DeleteObjectDto,
  ) {
    this.assertKeyAccess(user, dto.key, 'delete');

    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: dto.key,
    });

    await this.s3.send(command);

    return {
      success: true,
      key: dto.key,
    };
  }

  private validateFile(dto: PresignUploadDto) {
    const allowedTypes: Record<StoragePurpose, string[]> = {
      [StoragePurpose.RESUME]: ['application/pdf'],

      [StoragePurpose.VERIFICATION]: ['application/pdf'],

      [StoragePurpose.PORTFOLIO]: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
      ],
      [StoragePurpose.ORGANISATION_LOGO]: [
        'image/jpeg',
        'image/png',
        'image/webp',
      ],
    };

    const allowed = allowedTypes[dto.purpose];

    if (!allowed.includes(dto.contentType)) {
      throw new BadRequestException(
        `File type ${dto.contentType} is not allowed for ${dto.purpose}`,
      );
    }

    const maxSize = this.getMaxFileSize(dto.purpose);

    if (dto.fileSize > maxSize) {
      throw new BadRequestException(
        `File size exceeds the ${maxSize / (1024 * 1024)} MB limit`,
      );
    }

    const extension = extname(dto.fileName).toLowerCase();

    const allowedExtensions: Record<StoragePurpose, string[]> = {
      [StoragePurpose.RESUME]: ['.pdf'],
      [StoragePurpose.VERIFICATION]: ['.pdf'],
      [StoragePurpose.PORTFOLIO]: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
      [StoragePurpose.ORGANISATION_LOGO]: [
            '.jpg',
            '.jpeg',
            '.png',
            '.webp',
          ],
    };

    if (!allowedExtensions[dto.purpose].includes(extension)) {
      throw new BadRequestException(
        `File extension ${extension} is not allowed for ${dto.purpose}`,
      );
    }
  }

  private getMaxFileSize(purpose: StoragePurpose): number {
    switch (purpose) {
      case StoragePurpose.RESUME:
        return 5 * 1024 * 1024;

      case StoragePurpose.VERIFICATION:
        return 10 * 1024 * 1024;

      case StoragePurpose.PORTFOLIO:
        return 10 * 1024 * 1024;
      case StoragePurpose.ORGANISATION_LOGO:
        return 2 * 1024 * 1024;
    }
  }

  private getExtension(
    fileName: string,
    contentType: string,
  ): string {
    const extension = extname(fileName).toLowerCase();

    if (extension) {
      return extension;
    }

    const extensions: Record<string, string> = {
      'application/pdf': '.pdf',
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };

    return extensions[contentType] ?? '';
  }

  private buildKey(
    user: JwtAccessPayload,
    purpose: StoragePurpose,
    extension: string,
  ): string {
    const id = randomUUID();

    switch (purpose) {
      case StoragePurpose.RESUME:
        return `resumes/${user.sub}/${id}${extension}`;

      case StoragePurpose.VERIFICATION:
        return `verification-documents/${user.sub}/${id}${extension}`;

      case StoragePurpose.PORTFOLIO:
        return `portfolio/${user.sub}/${id}${extension}`;

      case StoragePurpose.ORGANISATION_LOGO:
        return `organisation-logos/${user.sub}/${id}${extension}`;
    }
  }

  private validatePurposeForRole(
    user: JwtAccessPayload,
    purpose: StoragePurpose,
  ) {
    if (user.role === 'admin') {
      throw new ForbiddenException(
        'Admins cannot upload storage files through this endpoint',
      );
    }

    if (
      purpose === StoragePurpose.RESUME &&
      user.role !== 'volunteer'
    ) {
      throw new ForbiddenException(
        'Only volunteers can upload resumes',
      );
    }

    if (
      purpose === StoragePurpose.PORTFOLIO &&
      user.role !== 'volunteer'
    ) {
      throw new ForbiddenException(
        'Only volunteers can upload portfolio files',
      );
    }

    if (
      purpose === StoragePurpose.VERIFICATION &&
      user.role !== 'organisation'
    ) {
      throw new ForbiddenException(
        'Only organisations can upload verification documents',
      );
    }
    if (
      purpose === StoragePurpose.ORGANISATION_LOGO &&
      user.role !== 'organisation'
    ) {
      throw new ForbiddenException(
        'Only organisations can upload organisation logos',
      );
    }
  }

  private assertKeyAccess(
  user: JwtAccessPayload,
  key: string,
  action: 'download' | 'delete',
) {
  // Admin can access all storage objects.
  if (user.role === 'admin') {
    return;
  }

  // Organisations can access only their own verification documents.
  if (user.role === 'organisation') {
      const allowedPrefixes = [
        `verification-documents/${user.sub}/`,
        `organisation-logos/${user.sub}/`,
      ];

      const hasAccess = allowedPrefixes.some((prefix) =>
        key.startsWith(prefix),
      );

      if (hasAccess) {
        return;
      }

      throw new ForbiddenException(
        `Organisations can ${action} only their own files`,
      );
    }

  // Volunteers can access only their own resumes and portfolios.
  if (user.role === 'volunteer') {
    const allowedPrefixes = [
      `resumes/${user.sub}/`,
      `portfolio/${user.sub}/`,
    ];

    const hasAccess = allowedPrefixes.some((prefix) =>
      key.startsWith(prefix),
    );

    if (hasAccess) {
      return;
    }
  }

  throw new ForbiddenException(
    'You do not have permission to access this file',
  );
}
  

  async verifyUpload(
  user: JwtAccessPayload,
  key: string,
) {
  this.assertKeyAccess(user, key, 'download');

  const object = await this.s3.send(
    new HeadObjectCommand({
      Bucket: this.bucket,
      Key: key,
    }),
  );

  if (!object.ContentLength || object.ContentLength <= 0) {
    throw new BadRequestException(
      'Uploaded file is empty or its size could not be verified',
    );
  }

  const prefix = `resumes/${user.sub}/`;
  const portfolioPrefix = `portfolio/${user.sub}/`;
  const verificationPrefix = `verification-documents/${user.sub}/`;
  const organisationLogoPrefix = `organisation-logos/${user.sub}/`;

  let purpose: StoragePurpose;

  if (key.startsWith(prefix)) {
    purpose = StoragePurpose.RESUME;
  } else if (key.startsWith(portfolioPrefix)) {
    purpose = StoragePurpose.PORTFOLIO;
  } else if (key.startsWith(verificationPrefix)) {
    purpose = StoragePurpose.VERIFICATION;
  } else if (key.startsWith(organisationLogoPrefix)) {
    purpose = StoragePurpose.ORGANISATION_LOGO;
  } else if (user.role === 'admin' || user.role === 'organisation') {
    // These users may inspect objects belonging to other users.
    // Their purpose must be inferred from the object key.
    if (key.startsWith('resumes/')) {
      purpose = StoragePurpose.RESUME;
    } else if (key.startsWith('portfolio/')) {
      purpose = StoragePurpose.PORTFOLIO;
    } else if (key.startsWith('verification-documents/')) {
      purpose = StoragePurpose.VERIFICATION;
    } else if (key.startsWith('organisation-logos/')) {
      purpose = StoragePurpose.ORGANISATION_LOGO;
    } else {
      throw new BadRequestException('Invalid storage key');
    }
  } else {
    throw new ForbiddenException('You cannot verify this file');
  }

  const maxSize = this.getMaxFileSize(purpose);

  if (object.ContentLength > maxSize) {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );

    throw new BadRequestException(
      'Uploaded file exceeds the allowed size limit',
    );
  }

  return {
    success: true,
    key,
    size: object.ContentLength,
    contentType: object.ContentType,
  };
}
}
