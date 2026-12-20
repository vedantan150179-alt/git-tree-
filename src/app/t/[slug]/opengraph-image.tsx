import { ImageResponse } from "next/og";
import { formatDateLong } from "@/lib/format";
import { getTreeDetailBySlug } from "@/lib/store";
import { findTreeGlaze } from "@/lib/styles";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function TreeOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  let title = "Gift Tree";
  let subtitle = "Leave a secret wrapped gift before it opens.";
  let glazeHex = "#2E6275";
  let countLabel = "";
  let isNewYear = false;

  const parsed = slugSchema.safeParse(rawSlug);
  if (parsed.success) {
    try {
      const detail = await getTreeDetailBySlug(parsed.data);
      if (detail) {
        title = detail.tree.title;
        glazeHex = findTreeGlaze(detail.tree.glaze).hex;
        isNewYear = detail.tree.occasion === "new-year";
        countLabel =
          detail.giftCount === 1
            ? isNewYear
              ? "1 New Year wish waiting"
              : "1 gift waiting"
            : isNewYear
              ? `${detail.giftCount} New Year wishes waiting`
              : `${detail.giftCount} gifts waiting`;
        subtitle = detail.isUnlocked
          ? isNewYear
            ? "New Year wishes are unlocked — open to celebrate!"
            : "Gifts are unlocked — open the tree to read every note."
          : `Opens ${formatDateLong(detail.tree.unlockAt, "UTC")}`;
      }
    } catch {
      // fall back to generic branded OG card
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "72px 84px",
          background:
            "radial-gradient(circle at 75% 40%, #2a3c60 0%, #152036 52%, #0e1525 100%)",
          color: "#faf5ec",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: "660px",
          }}
        >
          <div
            style={{
              fontSize: 28,
              fontStyle: "italic",
              color: "#f0dba6",
              marginBottom: 24,
            }}
          >
            {isNewYear ? "Gift Tree · New Year Wishes" : "Gift Tree"}
          </div>
          <div
            style={{
              fontSize: 68,
              lineHeight: 1.06,
              fontStyle: "italic",
              color: "#faf5ec",
              marginBottom: 22,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 26,
              fontFamily: "system-ui, sans-serif",
              color: "#c6d1e3",
              marginBottom: countLabel ? 26 : 0,
            }}
          >
            {subtitle}
          </div>
          {countLabel && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                alignSelf: "flex-start",
                padding: "12px 24px",
                borderRadius: 999,
                background: "#c24152",
                color: "#ffffff",
                fontSize: 22,
                fontFamily: "system-ui, sans-serif",
                fontWeight: 600,
              }}
            >
              {countLabel}
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginTop: 28,
              fontSize: 20,
              fontFamily: "system-ui, sans-serif",
              color: "#d5deed",
              opacity: 0.9,
            }}
          >
            <span>Built by Velvet_heart</span>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <circle cx="12" cy="5.5" r="3.4" fill="#faf5ec" />
              <circle cx="17.8" cy="9.2" r="3.4" fill="#faf5ec" />
              <circle cx="15.8" cy="15.8" r="3.4" fill="#faf5ec" />
              <circle cx="8.2" cy="15.8" r="3.4" fill="#faf5ec" />
              <circle cx="6.2" cy="9.2" r="3.4" fill="#faf5ec" />
              <circle cx="12" cy="11.5" r="3.6" fill="#f2c14e" />
            </svg>
          </div>
        </div>

        {/* Soft rounded evergreen island emblem */}
        <svg width="340" height="400" viewBox="0 0 340 400">
          <ellipse cx="170" cy="346" rx="120" ry="26" fill="#3b4d70" />
          <ellipse cx="170" cy="336" rx="118" ry="22" fill="#e8eff8" />
          <rect x="158" y="292" width="24" height="42" rx="6" fill="#624432" />
          <ellipse cx="170" cy="284" rx="108" ry="26" fill={glazeHex} />
          <ellipse cx="170" cy="240" rx="88" ry="25" fill={glazeHex} />
          <ellipse cx="170" cy="196" rx="68" ry="24" fill={glazeHex} />
          <ellipse cx="170" cy="154" rx="48" ry="22" fill={glazeHex} />
          <ellipse cx="170" cy="118" rx="30" ry="18" fill={glazeHex} />
          <polygon
            points="170,58 178,78 199,80 183,93 188,114 170,103 152,114 157,93 141,80 162,78"
            fill="#f7d88b"
          />
          <rect x="86" y="302" width="44" height="36" rx="6" fill="#b84452" />
          <rect x="104" y="302" width="8" height="36" fill="#dfbe76" />
          <rect x="206" y="308" width="48" height="30" rx="6" fill="#8796cc" />
          <rect x="226" y="308" width="8" height="30" fill="#f6f1e8" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
