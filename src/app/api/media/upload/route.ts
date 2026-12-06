import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB per image (fits Vercel Serverless payload)
const MAX_FILES_PER_REQUEST = 10;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const fileEntries = formData.getAll("files");
    const singleFile = formData.get("file");
    const files: File[] = [];

    for (const entry of [...fileEntries, ...(singleFile ? [singleFile] : [])]) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }

    if (files.length === 0) {
      return NextResponse.json({ error: "No image files provided." }, { status: 400 });
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES_PER_REQUEST} images can be uploaded at once.` },
        { status: 400 }
      );
    }

    const uploaded: {
      id: string;
      url: string;
      filename: string;
      mimeType: string;
      sizeBytes: number;
    }[] = [];

    for (const file of files) {
      const mimeType = (file.type || "").toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return NextResponse.json(
          { error: `Unsupported file type "${file.name}". Upload JPG, PNG, WebP, or AVIF.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `Image "${file.name}" exceeds the 4 MB limit.` },
          { status: 400 }
        );
      }

      const arrayBuf = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const asset = await prisma.mediaAsset.create({
        data: {
          filename: file.name.slice(0, 180) || "image.jpg",
          mimeType,
          sizeBytes: buffer.length,
          data: buffer,
        },
        select: {
          id: true,
          filename: true,
          mimeType: true,
          sizeBytes: true,
        },
      });

      uploaded.push({
        id: asset.id,
        url: `/api/media/${asset.id}`,
        filename: asset.filename,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
      });
    }

    return NextResponse.json({ assets: uploaded }, { status: 201 });
  } catch (err) {
    console.error("Media upload error:", err);
    return NextResponse.json({ error: "Failed to upload images." }, { status: 500 });
  }
}
