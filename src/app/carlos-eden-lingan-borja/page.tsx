import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ClientEffects from "@/components/ClientEffects";
import {
  SITE_NAME,
  SITE_URL,
  LEGAL_OWNER,
  LEGAL_LOCATION,
} from "@/lib/content";

const PAGE_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title:
    "Carlos Eden Lingan Borja (Charlie Lingan) — Titular Oficial | MiPrimerTelescopio.com",
  description:
    "Declaración oficial de titularidad y dirección editorial de MiPrimerTelescopio.com, propiedad de Carlos Eden Lingan Borja (Charlie Lingan). Propósito de nuestras guías de telescopios y accesorios, trayectoria empresarial y correo oficial.",
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title:
      "Carlos Eden Lingan Borja (Charlie Lingan) — Titular de MiPrimerTelescopio.com",
    description:
      "Conoce al fundador, titular legal y director editorial de MiPrimerTelescopio.com, nuestro enfoque práctico en astronomía amateur y el canal oficial de contacto.",
    url: PAGE_URL,
    siteName: SITE_NAME,
    locale: "es_US",
    type: "profile",
  },
};

const profileSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  name: "Carlos Eden Lingan Borja (Charlie Lingan) — Titular de MiPrimerTelescopio.com",
  url: PAGE_URL,
  inLanguage: "es",
  dateModified: "2026-12-23",
  isPartOf: {
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
  },
  mainEntity: {
    "@type": "Person",
    name: "Carlos Eden Lingan Borja",
    alternateName: "Charlie Lingan",
    jobTitle: "Fundador, Titular Legal y Director Editorial",
    email: "info@charlielingan.com",
    url: "https://charlielingan.com",
    sameAs: ["https://charlielingan.com"],
    knowsAbout: [
      "Guías de compra de telescopios para principiantes y regalos",
      "Compatibilidad de oculares, lentes de Barlow y monturas astronómicas",
      "Emprendimiento digital y construcción de marcas",
    ],
  },
};

const VENTURE_REFERENCES = [
  {
    brand: "You Minox",
    sector: "Cuidado personal y marca directa al consumidor",
    note: "Construcción de marca desde la formulación y cumplimiento normativo hasta una comunidad amplia respaldada por transparencia en el servicio.",
  },
  {
    brand: "Venzzio",
    sector: "Comercio electrónico y desarrollo de marca",
    note: "Enfoque disciplinado en presentación de producto, experiencia del cliente y consistencia comercial en mercados competitivos.",
  },
  {
    brand: "Proflimsa",
    sector: "Operación empresarial y abastecimiento técnico",
    note: "Experiencia de gestión comercial y suministro profesional que aporta criterio objetivo al evaluar durabilidad y valor real de cada equipo.",
  },
];

export default function CarlosEdenLinganBorjaPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />

      <main className="pt-[68px]">
        {/* Observatory Hero (Variant 1: Deep Cosmos Header) */}
        <section className="hero py-14 sm:py-20">
          <div className="hero-aurora" aria-hidden="true" />
          <div className="hero-grid" aria-hidden="true" />

          <div className="wrap relative max-w-5xl">
            <nav
              aria-label="Ruta de navegación"
              className="flex items-center gap-2 text-xs font-medium text-white/65"
            >
              <Link href="/" className="hover:text-white transition-colors">
                Inicio
              </Link>
              <span>/</span>
              <span className="text-[#38bdf8]">Titularidad Oficial</span>
            </nav>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#fef08a]">
              <span>Transparencia Editorial · {SITE_NAME}</span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Carlos Eden Lingan Borja{" "}
              <span className="text-gradient">(Charlie Lingan)</span>
            </h1>

            <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/80 sm:text-lg">
              <strong className="text-white">miprimertelescopio.com</strong> es
              propiedad de{" "}
              <strong className="text-white">
                CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan
              </strong>
              , fundador, titular legal y director editorial responsable del
              sitio. Esta página formaliza la titularidad del proyecto conforme
              a las políticas de{" "}
              <strong className="text-white">Google AdSense</strong>, el{" "}
              <strong className="text-white">
                Acuerdo Operativo de Amazon Afiliados
              </strong>{" "}
              y los principios de calidad{" "}
              <strong className="text-white">E-E-A-T</strong> de Google.
            </p>
          </div>
        </section>

        {/* Section 1: Niche Purpose — Choosing a First Telescope */}
        <section className="wrap max-w-5xl py-12 sm:py-16">
          <div className="card card-static p-6 sm:p-10">
            <span className="eyebrow">Propósito Astronómico del Sitio</span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-fxink sm:text-3xl">
              Por qué existe MiPrimerTelescopio.com para elegir tu primer telescopio sin errores
            </h2>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
              <p>
                Quien busca su primer telescopio o desea hacer un regalo
                memorable a un aficionado suele encontrarse con cajas que
                prometen aumentos imposibles, trípodes inestables y fichas
                técnicas pensadas únicamente en inglés.{" "}
                <strong>MiPrimerTelescopio.com</strong> nació para traducir la
                óptica básica a decisiones prácticas: cuánto espacio ocupa un
                tubo en tu balcón, qué apertura real conviene según tu
                presupuesto y qué esperar realmente al apuntar hacia los
                cráteres de la Luna, las bandas de Júpiter o los anillos de
                Saturno.
              </p>
              <p>
                Comparamos de forma estructurada marcas reconocidas como{" "}
                <strong>Celestron, Sky-Watcher, Gskyer y Orion</strong>{" "}
                disponibles en Amazon Estados Unidos, verificando facilidad de
                montaje, peso y compatibilidad exacta de oculares de 1.25&quot;
                y 2&quot;, lentes de Barlow, buscadores, adaptadores para
                celular y estuches de transporte. Nuestra meta es ofrecer datos
                claros, análisis honestos y recomendaciones útiles que ahorren
                tiempo, frustraciones y dinero antes de comprar.
              </p>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-fxsky/60 p-4">
                <p className="font-display text-sm font-extrabold text-fxbluedeep">
                  Apertura y Montaje Real
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Evaluamos estabilidad de montura, colimación y espacio en casa
                  antes que cifras infladas de aumento.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-fxsky/60 p-4">
                <p className="font-display text-sm font-extrabold text-fxbluedeep">
                  Expectativas Honestas
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Explicamos con realismo qué detalles lunares, planetarios y de
                  cielo profundo se observan con cada equipo.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-fxsky/60 p-4">
                <p className="font-display text-sm font-extrabold text-fxbluedeep">
                  Accesorios Compatibles
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Verificamos diámetros de enfocador, roscas y peso soportado
                  para evitar compras incompatibles.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Two-Column Split — Legal Governance + Business Trajectory */}
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Ownership & Compliance Column */}
            <div className="card card-static p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between">
              <div>
                <span className="eyebrow">Identificación Formal</span>
                <h2 className="mt-3 font-display text-xl font-extrabold text-fxink sm:text-2xl">
                  Respaldo legal y criterios de transparencia de MiPrimerTelescopio.com
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Cada comparativa, aviso de afiliados y política editorial del
                  portal opera bajo titularidad identificada y responsabilidad
                  directa.
                </p>

                <dl className="mt-6 divide-y divide-slate-200 text-sm">
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Titular Legal
                    </dt>
                    <dd className="mt-0.5 font-display font-extrabold text-fxink">
                      {LEGAL_OWNER}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Nombre Público
                    </dt>
                    <dd className="mt-0.5 font-bold text-fxink">
                      Charlie Lingan
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ubicación
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-700">
                      {LEGAL_LOCATION}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Estándares de Cumplimiento
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-700">
                      Google AdSense · Amazon Associates · Directrices E-E-A-T
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5 pt-4 border-t border-slate-200">
                <Link href="/" className="btn btn-buy text-xs">
                  Ir a la guía principal
                </Link>
                <Link href="/sobre-nosotros/" className="btn btn-ghost text-xs">
                  Metodología editorial
                </Link>
              </div>
            </div>

            {/* Business Trajectory Credential Card */}
            <div className="rounded-[22px] border border-white/10 bg-[#070d1f] p-6 text-white shadow-xl sm:p-8 lg:col-span-7">
              <span className="inline-flex items-center rounded-full border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
                Trayectoria Empresarial
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-white">
                Experiencia empresarial de Charlie Lingan al frente de MiPrimerTelescopio.com
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Como emprendedor digital y constructor de marcas consolidadas,
                Charlie Lingan traslada a este proyecto editorial una cultura de
                análisis exigente forjada en la operación real de negocios y
                marcas reconocidas:
              </p>

              <div className="mt-6 space-y-4">
                {VENTURE_REFERENCES.map((item) => (
                  <div
                    key={item.brand}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg font-extrabold text-[#f59e0b]">
                        {item.brand}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#38bdf8]">
                        {item.sector}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-white/75 sm:text-sm">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Official Founder Website (SINGLE external dofollow link) + Direct Contact */}
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {/* Founder Website Reference */}
            <div className="card card-static p-6 sm:p-8">
              <span className="eyebrow">Perfil del Fundador</span>
              <h2 className="mt-3 font-display text-xl font-extrabold text-fxink">
                Sitio personal y portafolio emprendedor del fundador de MiPrimerTelescopio.com
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
                Si quieres explorar la historia profesional del titular, sus
                artículos sobre negocios digitales y otras publicaciones
                temáticas que impulsa fuera del ámbito de la astronomía amateur,
                puedes{" "}
                <a
                  href="https://charlielingan.com"
                  target="_blank"
                  rel="noopener"
                  className="font-bold text-fxbluedeep underline decoration-fxblue/50 underline-offset-4 hover:text-prune"
                >
                  conocer más sobre Charlie Lingan
                </a>{" "}
                en su portal personal oficial.
              </p>
            </div>

            {/* Direct Official Contact */}
            <div className="card card-static border-[#38bdf8]/40 bg-gradient-to-br from-fxsky/80 via-white to-fxcream/40 p-6 sm:p-8">
              <span className="eyebrow">Canal Directo</span>
              <h2 className="mt-3 font-display text-xl font-extrabold text-fxink">
                Contacto directo para dudas astronómicas, correcciones y propuestas en MiPrimerTelescopio.com
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                ¿Tienes preguntas sobre nuestras comparativas de telescopios,
                deseas sugerir un accesorio para analizar, reportar una
                corrección técnica o enviar una consulta comercial? Escríbenos
                directamente al correo oficial:
              </p>
              <div className="mt-5">
                <a
                  href="mailto:info@charlielingan.com"
                  className="btn btn-lime text-sm"
                >
                  info@charlielingan.com
                </a>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Atención directa para lectores, correcciones editoriales y
                asuntos de titularidad de {SITE_NAME}.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <ClientEffects stickyBar={false} />
    </>
  );
}
