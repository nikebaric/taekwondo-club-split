import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminNewsForm } from "@/app/admin/objava/admin-news-form";
import { adminLoginRedirect, getAdminPage } from "@/i18n/admin-page";
import { isAdminSession } from "@/lib/auth-check";
import {
  extractDescriptionPlainFromBodyHtml,
  extractYoutubeWatchHintFromBody,
} from "@/lib/news-extract-body";
import { normalizeNewsDescriptionPlain } from "@/lib/news-compose-body";
import { resolveHeroCoverSrc } from "@/lib/news-cover";
import { resolveArticleGallery } from "@/lib/news-resolve-gallery";
import { findLocalPostBySlug } from "@/lib/news-store";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a } = await getAdminPage();
  const { slug } = await params;
  const post = await findLocalPostBySlug(slug);
  return { title: post ? a.news.editMeta(post.title) : a.news.editTitle };
}

export default async function AdminEditNewsPage({ params }: Props) {
  const { locale, lp, a } = await getAdminPage();
  const { slug } = await params;
  if (!(await isAdminSession())) {
    redirect(adminLoginRedirect(`/admin/objava/${slug}`, locale));
  }

  const post = await findLocalPostBySlug(slug);
  if (!post) notFound();

  const descriptionPlain = normalizeNewsDescriptionPlain(
    post.descriptionPlain?.trim() || extractDescriptionPlainFromBodyHtml(post.bodyHtml),
  );

  const gallery = resolveArticleGallery(post);
  const initialCoverSrc = resolveHeroCoverSrc(post, gallery.images);
  const youtubeInitial =
    (post.galleryYoutubeEmbeds ?? []).join("\n").trim() ||
    post.youtubeEmbedStored?.trim() ||
    extractYoutubeWatchHintFromBody(post.bodyHtml) ||
    "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-gold)]">{a.eyebrow}</p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl tracking-[0.06em] text-slate-900 sm:text-4xl">
        {a.news.editTitle}
      </h1>
      <p className="mt-2 font-mono text-sm text-[var(--muted)]">{slug}</p>
      <div className="mt-10">
        <AdminNewsForm
          mode="edit"
          editSlug={slug}
          initialTitle={post.title}
          initialDescription={descriptionPlain}
          initialYoutube={youtubeInitial}
          hasGalleryImages={gallery.images.length > 0}
          hasGalleryVideos={gallery.videos.length > 0}
          hasYoutube={gallery.youtubeEmbeds.length > 0}
          existingImageSrcs={gallery.images}
          initialCoverSrc={initialCoverSrc}
          initialPublishedAtIso={post.date}
          a={{
            newsForm: a.newsForm,
            galleryFields: (({ coverOption: _c, ...rest }) => rest)(a.galleryFields),
            saveFailed: a.saveFailed, networkErrorRetry: a.networkErrorRetry, saving: a.saving, saveChanges: a.saveChanges, deleteFailed: a.deleteFailed, networkError: a.networkError, back: a.back,
          }}
          listPath={lp("/admin/objava")}
          newsPath={lp("/portal-novosti")}
        />
      </div>
    </div>
  );
}
