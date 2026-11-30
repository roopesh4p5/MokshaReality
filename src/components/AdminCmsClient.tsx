"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, FileText, Shield } from "lucide-react";

interface BlogRow {
  id: string;
  title: string;
  slug: string;
  category: string;
  publishStatus: string;
  publishedAt: string;
}

interface AuditRow {
  id: string;
  userName: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
}

export function AdminCmsClient({
  blogs,
  audits,
}: {
  blogs: BlogRow[];
  audits: AuditRow[];
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Upcoming projects in Bengaluru");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [saving, setSaving] = useState(false);

  async function handlePublishPost(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "BLOG",
          title,
          category,
          excerpt,
          content,
          seoTitle,
          publishStatus: "PUBLISHED",
        }),
      });
      if (res.ok) window.location.reload();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
          Editorial &amp; Governance
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          SEO Blog CMS &amp; Audit Trail
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* New Blog Form */}
        <form
          onSubmit={handlePublishPost}
          className="lg:col-span-6 bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#C8A46B]" />
            Publish SEO Article
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Article Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
              >
                <option value="Upcoming projects in Bengaluru">Upcoming projects in Bengaluru</option>
                <option value="Location & investment guides">Location &amp; investment guides</option>
                <option value="Property buying and home-loan explainers">Buying &amp; Home-Loan Guides</option>
                <option value="RERA & property documentation awareness">RERA &amp; Legal Awareness</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SEO Title (Optional)</label>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Excerpt *</label>
            <textarea
              required
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Body Content *</label>
            <textarea
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Use ### for headings and double newlines between paragraphs..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4 text-[#C8A46B]" />
            {saving ? "Publishing..." : "Publish Article"}
          </button>
        </form>

        {/* Published Articles & Audit Log */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-2xl font-semibold">Published Articles ({blogs.length})</h2>
            <div className="divide-y divide-[#EFE9DF] max-h-60 overflow-y-auto">
              {blogs.map((b) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <Link
                      href={`/blog/${b.slug}`}
                      target="_blank"
                      className="font-semibold text-[#141418] hover:text-[#9D7A42]"
                    >
                      {b.title}
                    </Link>
                    <p className="text-[#6E685F]">{b.category}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-semibold">
                    {b.publishStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#C8A46B]" />
              Administrative Audit Trail
            </h2>
            <div className="divide-y divide-[#EFE9DF] max-h-60 overflow-y-auto text-xs">
              {audits.map((a) => (
                <div key={a.id} className="py-2 space-y-0.5">
                  <div className="flex justify-between font-semibold">
                    <span className="text-[#8A6D3B]">{a.action}</span>
                    <span className="text-[#8A8377]">
                      {new Date(a.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-[#2A292E]">
                    {a.summary} <span className="text-[#6E685F]">— {a.userName}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
