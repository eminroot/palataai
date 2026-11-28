import React from "react";
import { Link } from "react-router-dom";
import { Scale } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import { Eyebrow } from "@/components/lp/primitives";
import { BRAND } from "@/lib/brand";
import { useLang, type Tx } from "@/i18n";

/**
 * Terms and Privacy, in plain language and both languages. Drafts for a pilot: each
 * hospital's own data protection assessment and contract replace them before a camera is
 * connected.
 */

type Section = { heading: Tx; body: Tx };

const TERMS: Section[] = [
  {
    heading: { en: `1. What ${BRAND} is`, az: `1. ${BRAND} nədir` },
    body: {
      en: `${BRAND} is software that reads a hospital's existing camera streams, looks for events such as falls and bed exits, and alerts the hospital's own staff. It supports nursing care; it does not provide care, diagnose, or replace the observation a hospital's policies require.`,
      az: `${BRAND} xəstəxananın mövcud kamera yayımlarını oxuyan, yıxılma və çarpayıdan qalxma kimi halları axtaran və xəstəxananın öz işçilərinə xəbər verən proqramdır. O, tibb bacılarına kömək edir; qulluq göstərmir, diaqnoz qoymur və xəstəxana qaydalarının tələb etdiyi müşahidəni əvəz etmir.`,
    },
  },
  {
    heading: { en: "2. Who uses it", az: "2. Kim istifadə edir" },
    body: {
      en: "Hospitals that have signed an agreement with us, and the staff they give accounts to. Nurses see the wards they work on; administrators connect cameras, set up wards and manage access.",
      az: "Bizimlə müqavilə bağlamış xəstəxanalar və onların hesab verdiyi işçilər. Tibb bacıları işlədikləri şöbələri görür; administratorlar kameraları qoşur, şöbələri qurur və girişi idarə edir.",
    },
  },
  {
    heading: { en: "3. Alerts are not guarantees", az: "3. Xəbərdarlıq zəmanət deyil" },
    body: {
      en: `Cameras can be blocked, switched off or unable to see. Models can miss an event or raise one that did not happen. ${BRAND} reports when a camera stops sending, but staff remain responsible for rounds and for every clinical decision.`,
      az: `Kamera bağlana, sönə və ya görə bilməyə bilər. Model halı buraxa və ya olmayan halı bildirə bilər. ${BRAND} kamera dayananda xəbər verir, lakin obxodlara və hər klinik qərara işçilər cavabdehdir.`,
    },
  },
  {
    heading: { en: "4. Your account", az: "4. Hesabınız" },
    body: {
      en: "Keep your sign-in to yourself and sign out of shared screens. Every view of a camera, every change to a patient's watch list and every export is recorded in the hospital's audit log under your name.",
      az: "Giriş məlumatlarınızı heç kimə verməyin və ortaq ekranlardan çıxış edin. Kameraya hər baxış, xəstənin izləmə siyahısındakı hər dəyişiklik və hər ixrac adınızla xəstəxananın audit jurnalına yazılır.",
    },
  },
  {
    heading: { en: "5. What you may not do", az: "5. Nə etmək olmaz" },
    body: {
      en: `Do not look at a patient's camera without a care reason, copy or record what you see, share your account, or use ${BRAND} to watch staff or visitors.`,
      az: `Qulluq səbəbi olmadan xəstənin kamerasına baxmayın, gördüyünüzü köçürməyin və ya yazmayın, hesabınızı paylaşmayın, ${BRAND}-dan işçiləri və ziyarətçiləri izləmək üçün istifadə etməyin.`,
    },
  },
  {
    heading: { en: "6. This demo", az: "6. Bu demo" },
    body: {
      en: "The site you are using is a demonstration. Its hospital, patients, cameras and events are made up, new events are simulated, and accounts are kept only in your own browser.",
      az: "İstifadə etdiyiniz sayt demonstrasiyadır. Burada göstərilən xəstəxana, xəstələr, kameralar və hadisələr uydurmadır, yeni hadisələr simulyasiyadır, hesablar isə yalnız brauzerinizdə saxlanılır.",
    },
  },
];

const PRIVACY: Section[] = [
  {
    heading: { en: "1. Where the video goes", az: "1. Video hara gedir" },
    body: {
      en: "Nowhere outside the hospital. Camera streams are read and analysed by a server in the hospital's own server room. The console and the ward's phones receive alerts and camera frames over the hospital's network. We never receive video.",
      az: "Xəstəxanadan kənara heç yerə. Kamera yayımlarını xəstəxananın öz server otağındakı server oxuyur və təhlil edir. Panel və şöbənin telefonları xəbərdarlıqları və kadrları xəstəxana şəbəkəsi ilə alır. Biz heç vaxt video almırıq.",
    },
  },
  {
    heading: { en: "2. What is kept", az: "2. Nə saxlanılır" },
    body: {
      en: "Live video is analysed and dropped. For each event a short clip is kept on the server for 72 hours and then deleted. The event record (time, room, kind of event, who answered and what they wrote) is kept as part of the patient's care record.",
      az: "Canlı video təhlil olunur və saxlanılmır. Hər hadisə üçün qısa klip serverdə 72 saat saxlanılır, sonra silinir. Hadisə qeydi (vaxt, palata, halın növü, kim cavab verdi və nə yazdı) xəstənin qulluq qeydlərinin bir hissəsi kimi qalır.",
    },
  },
  {
    heading: { en: "3. What is never done", az: "3. Nə heç vaxt edilmir" },
    body: {
      en: `No face recognition: ${BRAND} finds people and their posture, never who they are. No watching of bathrooms or other masked areas. No sale or sharing of anything with third parties.`,
      az: `Üz tanıma yoxdur: ${BRAND} insanı və onun vəziyyətini görür, kim olduğunu yox. Hamamlar və gizlədilmiş yerlər izlənmir. Heç nə üçüncü tərəflərə satılmır və ya verilmir.`,
    },
  },
  {
    heading: { en: "4. Who decides", az: "4. Kim qərar verir" },
    body: {
      en: "The hospital controls all patient data and decides, with its data protection officer, which wards and beds are monitored. A patient or their representative can ask for monitoring to be switched off for their bed.",
      az: "Bütün xəstə məlumatlarına xəstəxana nəzarət edir və hansı şöbə və çarpayıların izlənəcəyinə məlumatların qorunması üzrə məsul şəxslə birlikdə qərar verir. Xəstə və ya onun nümayəndəsi öz çarpayısı üçün izləmənin söndürülməsini istəyə bilər.",
    },
  },
  {
    heading: { en: "5. Cookies and storage", az: "5. Kukilər və yaddaş" },
    body: {
      en: "Only what keeps you signed in and remembers your choices, such as the language and the ward you are watching. There are no advertising or tracking cookies.",
      az: "Yalnız sizi sistemdə saxlayan və seçimlərinizi (dil, izlədiyiniz şöbə) xatırlayan məlumatlar. Reklam və izləmə kukiləri yoxdur.",
    },
  },
];

function LegalPage({ title, sections }: { title: Tx; sections: Section[] }) {
  const { t, tx } = useLang();
  return (
    <LpPage>
      <LpHero eyebrow={<Eyebrow icon={Scale}>{t("Draft for a pilot · 28 November 2026", "Pilot üçün layihə · 28 noyabr 2026")}</Eyebrow>} title={tx(title)} />
      <section className="lp-sec" style={{ paddingBottom: 120 }}>
        <div className="lp-shell">
          <article className="lp-doc">
            {sections.map((s) => (
              <section key={s.heading.en}>
                <h2>{tx(s.heading)}</h2>
                <p>{tx(s.body)}</p>
              </section>
            ))}
            <p style={{ marginTop: 40 }}>
              <Link to="/" style={{ borderBottom: "1px solid rgba(15,31,61,.25)", color: "#0f1f3d" }}>
                ← {t("Back to the home page", "Ana səhifəyə qayıt")}
              </Link>
            </p>
          </article>
        </div>
      </section>
    </LpPage>
  );
}

export function Terms() {
  return <LegalPage title={{ en: "Terms of Service", az: "İstifadə şərtləri" }} sections={TERMS} />;
}

export function Privacy() {
  return <LegalPage title={{ en: "Privacy Policy", az: "Məxfilik siyasəti" }} sections={PRIVACY} />;
}
