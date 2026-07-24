require("dotenv").config();
require('dotenv').config({ override: true });
const express = require("express");
const OSS = require("ali-oss");
const { STS } = require("ali-oss");
const { getCredential } = require("ali-oss/lib/common/signUtils");
const { getStandardRegion } = require("ali-oss/lib/common/utils/getStandardRegion");
const { policy2Str } = require("ali-oss/lib/common/utils/policy2Str");
const { url } = require("inspector");

async function generateSignature() {
  const bucket = process.env.OSS_BUCKET_NAME;
  const region = process.env.OSS_REGION;
  const roleArn = process.env.OSS_STS_ROLE_ARN;
  const accessKeyIdLong = process.env.OSS_ACCESS_KEY_ID;
  const accessKeySecretLong = process.env.OSS_ACCESS_KEY_SECRET;
  console.log('当前读取的 AccessKey ID:', process.env.OSS_ACCESS_KEY_ID);
  console.log('当前读取的 AccessKey Secret:', process.env.OSS_ACCESS_KEY_SECRET);
  if (!bucket || !region || !roleArn || !accessKeyIdLong || !accessKeySecretLong) {
    throw new Error(
      "缺少必要环境变量: OSS_ACCESS_KEY_ID / OSS_ACCESS_KEY_SECRET / OSS_STS_ROLE_ARN / OSS_BUCKET_NAME / OSS_REGION"
    );
  }

  const sts = new STS({
    accessKeyId: accessKeyIdLong,
    accessKeySecret: accessKeySecretLong,
  });

  const result = await sts.assumeRole(roleArn, "", 3600, "upload-session");
  const accessKeyId = result.credentials.AccessKeyId;
  const accessKeySecret = result.credentials.AccessKeySecret;
  const securityToken = result.credentials.SecurityToken;

  const client = new OSS({
    bucket,
    region,
    accessKeyId,
    accessKeySecret,
    stsToken: securityToken,
    authorizationV4: true,
  });

  const now = new Date();
  const expirationDate = new Date(now.getTime() + 10 * 60 * 1000);

  const pad2 = (n) => String(n).padStart(2, "0");
  const formatDateToUTC = (d) =>
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(
      d.getUTCHours()
    )}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;

  const formattedDate = formatDateToUTC(now);
  const shortDate = formattedDate.split("T")[0];
  const credential = getCredential(shortDate, getStandardRegion(region), accessKeyId);

  const month = now.getMonth() + 1;
  const day = now.getDate();
  const formatted = `${month.toString().padStart(2, '0')}/${day.toString().padStart(2, '0')}`
  const dir = `douyin/`
  // const dir = process.env.OSS_UPLOAD_DIR || "user-dir/";
  const policy = {
    expiration: expirationDate.toISOString(),
    conditions: [
      { bucket },
      { "x-oss-credential": credential },
      { "x-oss-signature-version": "OSS4-HMAC-SHA256" },
      { "x-oss-date": formattedDate },
      ["starts-with", "$key", dir],
    ],
  };

  if (securityToken) {
    policy.conditions.push({ "x-oss-security-token": securityToken });
  }
  const signature = client.signPostObjectPolicyV4(policy, now);
  const host = `https://${bucket}.${region}.aliyuncs.com`
  const response = {
    host,
    policy: Buffer.from(policy2Str(policy), "utf8").toString("base64"),
    x_oss_signature_version: "OSS4-HMAC-SHA256",
    x_oss_credential: credential,
    x_oss_date: formattedDate,
    signature,
    x_oss_signature: signature,
    dir,
    security_token: securityToken,
    url:`${bucket}.oss-cn-beijing.aliyuncs.com/`
  };

  const callbackUrl = process.env.OSS_CALLBACK_URL;
  if (callbackUrl) {
    const callbackBody =
      process.env.OSS_CALLBACK_BODY ||
      "filename=${object}&size=${size}&mimeType=${mimeType}&height=${imageInfo.height}&width=${imageInfo.width}";

    const callback = {
      callbackUrl,
      callbackBody,
      callbackBodyType: "application/x-www-form-urlencoded",
    };
    response.callback = Buffer.from(JSON.stringify(callback)).toString("base64");
  }

  return response;
}


exports.getpolice = async (req, res) => {
  try {
    const data = await generateSignature( );
    res.json(data);
  } catch (err) {
    console.error("Error generating signature:", err);
    res.status(500).json({
      message: "Error generating signature",
      details: process.env.NODE_ENV === "production" ? undefined : err.message,
    });
  }
};