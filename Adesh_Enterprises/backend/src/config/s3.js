const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const LOCAL_KYC_ROOT = path.join(__dirname, '../../uploads/private_kyc');

function isS3Configured() {
  return Boolean(
    process.env.AWS_S3_BUCKET &&
    process.env.AWS_REGION &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY
  );
}

function getS3Client() {
  return new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
  });
}

async function uploadLabourKycDoc({ labourCode, docType, file }) {
  const safeCode = String(labourCode).replace(/[^A-Za-z0-9_-]/g, '_');
  const safeDoc = docType === 'passbook' ? 'passbook' : 'aadhaar';
  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const objectKey = `labours/${safeCode}/${safeDoc}-${Date.now()}${ext}`;

  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: objectKey,
        Body: file.buffer,
        ContentType: file.mimetype || 'application/octet-stream',
        ServerSideEncryption: 'AES256',
        Metadata: {
          labour_code: safeCode,
          doc_type: safeDoc
        }
      })
    );
    return { storage: 's3', key: objectKey };
  }

  // Local fallback directory when AWS S3 env vars are not set yet
  const localDir = path.join(LOCAL_KYC_ROOT, 'labours', safeCode);
  fs.mkdirSync(localDir, { recursive: true });
  const localFile = path.join(LOCAL_KYC_ROOT, objectKey);
  fs.writeFileSync(localFile, file.buffer);
  return { storage: 'local', key: objectKey };
}

async function getLabourKycAccessUrl(objectKey, labourId) {
  if (!objectKey) return null;
  if (isS3Configured() && !objectKey.startsWith('local:')) {
    const client = getS3Client();
    const cmd = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: objectKey
    });
    const signedUrl = await getSignedUrl(client, cmd, { expiresIn: 300 });
    return { url: signedUrl, storage: 's3', key: objectKey };
  }
  return {
    url: `/api/admin/my-labours/${labourId}/kyc-file?key=${encodeURIComponent(objectKey)}`,
    storage: 'local',
    key: objectKey
  };
}

function resolveLocalKycPath(objectKey) {
  const normalized = path.normalize(objectKey).replace(/^(\.\.(\/|\\|$))+/, '');
  return path.join(LOCAL_KYC_ROOT, normalized);
}


async function uploadManagerKycDoc({ managerCode, docType, file }) {
  const safeCode = String(managerCode).replace(/[^A-Za-z0-9_-]/g, '_');
  const safeDoc = docType === 'passbook' ? 'passbook' : 'aadhaar';
  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const objectKey = `managers/${safeCode}/${safeDoc}-${Date.now()}${ext}`;

  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: objectKey,
        Body: file.buffer,
        ContentType: file.mimetype || 'application/octet-stream',
        ServerSideEncryption: 'AES256',
        Metadata: {
          manager_code: safeCode,
          doc_type: safeDoc
        }
      })
    );
    return { storage: 's3', key: objectKey };
  }

  const localDir = path.join(LOCAL_KYC_ROOT, 'managers', safeCode);
  fs.mkdirSync(localDir, { recursive: true });
  const localFile = path.join(LOCAL_KYC_ROOT, objectKey);
  fs.writeFileSync(localFile, file.buffer);
  return { storage: 'local', key: objectKey };
}

async function getManagerKycAccessUrl(objectKey, managerId) {
  if (!objectKey) return null;
  if (isS3Configured() && !objectKey.startsWith('local:')) {
    const client = getS3Client();
    const cmd = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: objectKey
    });
    const signedUrl = await getSignedUrl(client, cmd, { expiresIn: 300 });
    return { url: signedUrl, storage: 's3', key: objectKey };
  }
  return {
    url: `/api/admin/managers/${managerId}/kyc-file?key=${encodeURIComponent(objectKey)}`,
    storage: 'local',
    key: objectKey
  };
}
module.exports = {
  uploadManagerKycDoc,
  getManagerKycAccessUrl,
  isS3Configured,
  uploadLabourKycDoc,
  getLabourKycAccessUrl,
  resolveLocalKycPath
};
