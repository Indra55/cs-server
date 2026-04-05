const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { GetObjectCommand } = require("@aws-sdk/client-s3");

/**
 * Generates a signed URL for an S3 object
 * @param {S3Client} s3Client 
 * @param {string} bucket 
 * @param {string} key 
 * @param {number} expiresIn Seconds until expiry (default 3600)
 * @returns {Promise<string>}
 */
const generatePresignedUrl = async (s3Client, bucket, key, expiresIn = 3600) => {
  if (!key) return null;
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  return await getSignedUrl(s3Client, command, { expiresIn });
};

module.exports = { generatePresignedUrl };
