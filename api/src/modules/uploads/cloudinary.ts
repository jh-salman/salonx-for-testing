import { v2 as cloudinary } from "cloudinary";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (typeof v !== "string" || !v.trim()) {
    throw new Error(`${name} is not set`);
  }
  return v.trim();
}

let configured = false;

export function ensureCloudinaryConfigured(): void {
  if (configured) return;

  // Prefer CLOUDINARY_URL if provided, else explicit keys.
  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (typeof cloudinaryUrl === "string" && cloudinaryUrl.trim()) {
    cloudinary.config({ cloudinary_url: cloudinaryUrl.trim() });
    configured = true;
    return;
  }

  cloudinary.config({
    cloud_name: requireEnv("CLOUDINARY_CLOUD_NAME"),
    api_key: requireEnv("CLOUDINARY_API_KEY"),
    api_secret: requireEnv("CLOUDINARY_API_SECRET"),
    secure: true,
  });
  configured = true;
}

export async function uploadImageBuffer(args: {
  buffer: Buffer;
  folder: string;
  publicId?: string;
}): Promise<{ secureUrl: string; publicId: string }> {
  ensureCloudinaryConfigured();

  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: args.folder,
        public_id: args.publicId,
        resource_type: "image",
      },
      (err: unknown, res: { secure_url?: string; public_id?: string } | undefined) => {
        if (err || !res?.secure_url || !res?.public_id) {
          return reject(err ?? new Error("Cloudinary upload failed"));
        }
        resolve({ secure_url: res.secure_url, public_id: res.public_id });
      }
    );
    stream.end(args.buffer);
  });

  return { secureUrl: result.secure_url, publicId: result.public_id };
}

