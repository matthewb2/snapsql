import Image from "next/image";
import Link from "next/link";

const GITHUB_URL = "https://github.com/matthewb2/snapsql";

const FEATURES = [
  {
    title: "빠른 구동과 가벼운 그리드",
    description:
      "Electron + 바닐라 TypeScript 기반으로 프레임워크 오버헤드를 줄이고, 보이는 행만 렌더링해 대용량 조회 결과도 매끄럽게 탐색합니다.",
  },
  {
    title: "직관적인 직접 편집 & CRUD",
    description:
      "테이블 값을 직접 수정하고 NULL/문자열을 구분하며, 기본 키(PK) 기반 변경 내역을 안전하게 반영하는 워크플로우를 제공합니다.",
  },
  {
    title: "PostgreSQL · MariaDB · H2 통합",
    description:
      "멀티 DB 어댑터 구조로 여러 데이터베이스에 연결하고 스키마·테이블·컬럼 메타데이터 탐색과 SQL 실행을 한 곳에서 수행합니다.",
  },
  {
    title: "명확한 프로세스 분리와 보안",
    description:
      "DB 연결 정보와 쿼리 실행, 트랜잭션 처리는 Electron Main Process에서 담당하고 Renderer는 안전한 IPC 브리지로만 호출합니다.",
  },
];

const ARCHITECTURE_LAYERS = [
  {
    layer: "Renderer (Vanilla TypeScript)",
    detail:
      "좌측 탐색 트리, SQL 에디터, 가상 스크롤 DataGrid, 상태 바를 직접 DOM 제어로 구성해 반응성과 제어력을 높였습니다.",
  },
  {
    layer: "Preload Bridge (contextBridge)",
    detail:
      "허용된 IPC 채널만 안전하게 노출해 화면에서는 DB 자격증명이나 Node API에 직접 접근하지 않도록 분리합니다.",
  },
  {
    layer: "Main Process (Node.js & Adapters)",
    detail:
      "PostgreSQL(pg), MariaDB, H2 어댑터와 커넥션 풀, 메타데이터 캐시, 쿼리 실행/취소 및 CRUD SQL 생성을 담당합니다.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f7fbfa] text-[#1f2d2c]">
      <header className="sticky top-0 z-20 border-b border-[#d7e8e5] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/snapsql_logo.svg" alt="SnapSQL 로고" width={34} height={34} className="rounded-full" priority />
            <span className="text-lg font-bold tracking-tight text-[#1f2d2c]">SnapSQL</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#56716e] md:flex">
            <a href="#features" className="transition hover:text-[#2f6662]">주요 기능</a>
            <a href="#databases" className="transition hover:text-[#2f6662]">지원 DB</a>
            <a href="#architecture" className="transition hover:text-[#2f6662]">아키텍처</a>
          </nav>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#2f6662] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#275552]"
          >
            GitHub 보기
          </a>
        </div>
      </header>

      <main>
        <section className="border-b border-[#d7e8e5] bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:py-20">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#cde3e0] bg-[#edf7f6] px-3 py-1 text-xs font-semibold text-[#3f7f7a]">
                Electron · Vanilla TypeScript · Multi-DB Client
              </div>

              <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-[#1f2d2c] sm:text-5xl">
                빠르고 직관적인 범용 DB 클라이언트{" "}
                <span className="text-[#5b9b96]">SnapSQL</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#5a706d] sm:text-lg">
                복잡한 관리 도구 대신, 즉각적인 반응성과 깔끔한 데이터 조회·편집 흐름에 집중했습니다.
                PostgreSQL, MariaDB, H2 환경을 가볍게 탐색하고 쿼리를 실행하며 셀 단위 데이터를 바로 수정해 보세요.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-lg bg-[#5b9b96] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f7f7a]"
                >
                  소스코드 저장소 보기
                </a>
                <a
                  href="#architecture"
                  className="inline-flex items-center justify-center rounded-lg border border-[#bfd8d4] bg-white px-5 py-3 text-sm font-semibold text-[#2f6662] transition hover:bg-[#f2f8f7]"
                >
                  설계 구조 살펴보기
                </a>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[560px]">
              <div className="rounded-2xl border border-[#cfe3e0] bg-white shadow-[0_20px_50px_rgba(47,102,98,0.12)] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#dbeae7] bg-[#f6fbfa] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e7b8b2]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ead9a8]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#b9d9c9]" />
                    <span className="ml-3 text-xs font-semibold text-[#4f6f6c]">SnapSQL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#edf7f6] px-2.5 py-1 text-[10px] font-semibold text-[#3f7f7a]">Local PostgreSQL 연결됨</span>
                  </div>
                </div>

                <div className="border-b border-[#e3eeec] bg-white px-3 py-2 flex items-center gap-2 text-[10px]">
                  <span className="rounded-md bg-[#5b9b96] px-2 py-1 font-semibold text-white">실행</span>
                  <span className="rounded-md border border-[#d7e8e5] px-2 py-1 text-[#56716e]">+ 행</span>
                  <span className="rounded-md border border-[#d7e8e5] px-2 py-1 text-[#56716e]">변경 저장</span>
                  <span className="ml-auto text-[#7a918f]">shop · public</span>
                </div>

                <div className="grid grid-cols-[150px_1fr] min-h-[320px]">
                  <div className="border-r border-[#e3eeec] bg-[#fbfefd] p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#7a918f]">Explorer</div>
                    <div className="mt-3 space-y-1.5 text-[11px]">
                      <div className="flex items-center gap-2 rounded-md px-2 py-1 text-[#44615f]">
                        <span className="text-[#8aa3a0]">▾</span><span className="font-semibold">public</span>
                      </div>
                      <div className="ml-4 flex items-center gap-2 rounded-md bg-[#edf7f6] px-2 py-1 font-medium text-[#2f6662]">
                        <span className="text-[#5b9b96]">▦</span><span>users</span>
                      </div>
                      <div className="ml-4 flex items-center gap-2 rounded-md px-2 py-1 text-[#617a78]">
                        <span className="text-[#9ab0ad]">▦</span><span>orders</span>
                      </div>
                      <div className="ml-4 flex items-center gap-2 rounded-md px-2 py-1 text-[#617a78]">
                        <span className="text-[#9ab0ad]">▦</span><span>products</span>
                      </div>
                      <div className="ml-4 flex items-center gap-2 rounded-md px-2 py-1 text-[#617a78]">
                        <span className="text-[#9ab0ad]">👁</span><span>active_users_v</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2 rounded-md px-2 py-1 text-[#44615f]">
                        <span className="text-[#8aa3a0]">▸</span><span className="font-semibold">sales</span>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <div className="border-b border-[#e3eeec] bg-[#fbfefd]">
                      <div className="flex items-center justify-between px-3 py-2 text-[10px] text-[#7a918f]">
                        <span className="font-semibold text-[#56716e]">SQL</span>
                        <span>Ctrl/Cmd + Enter</span>
                      </div>
                      <div className="px-3 pb-3 font-mono text-[10px] leading-5 text-[#355250]">
                        <div><span className="text-[#3f7f7a]">SELECT</span> * <span className="text-[#3f7f7a]">FROM</span> <span className="text-[#2f6662]">&quot;public&quot;.&quot;users&quot;</span></div>
                        <div><span className="text-[#3f7f7a]">ORDER BY</span> id <span className="text-[#3f7f7a]">LIMIT</span> 200;</div>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between px-3 py-2 text-[10px] border-b border-[#e3eeec] bg-white">
                        <span className="font-semibold text-[#56716e]">결과 · public.users</span>
                        <span className="text-[#7a918f]">8 rows · 12ms</span>
                      </div>
                      <div className="overflow-hidden">
                        <table className="w-full text-[10px]">
                          <thead className="bg-[#f6fbfa] text-[#56716e]">
                            <tr className="border-b border-[#e3eeec]">
                              <th className="px-2 py-2 text-left font-semibold w-10">id</th>
                              <th className="px-2 py-2 text-left font-semibold">name</th>
                              <th className="px-2 py-2 text-left font-semibold">email</th>
                              <th className="px-2 py-2 text-left font-semibold">role</th>
                              <th className="px-2 py-2 text-left font-semibold">active</th>
                            </tr>
                          </thead>
                          <tbody className="text-[#3f5f5d]">
                            <tr className="border-b border-[#eef5f4] bg-[#f3faf8]">
                              <td className="px-2 py-2">1</td>
                              <td className="px-2 py-2">김민수</td>
                              <td className="px-2 py-2 text-[#688381]">minsu@example.com</td>
                              <td className="px-2 py-2"><span className="rounded bg-[#e8f3f1] px-1.5 py-0.5 text-[#2f6662]">admin</span></td>
                              <td className="px-2 py-2 text-[#3f7f7a]">true</td>
                            </tr>
                            <tr className="border-b border-[#eef5f4]">
                              <td className="px-2 py-2">2</td>
                              <td className="px-2 py-2">Lee Hana</td>
                              <td className="px-2 py-2 text-[#688381]">hana@example.com</td>
                              <td className="px-2 py-2">user</td>
                              <td className="px-2 py-2 text-[#3f7f7a]">true</td>
                            </tr>
                            <tr className="border-b border-[#eef5f4]">
                              <td className="px-2 py-2">3</td>
                              <td className="px-2 py-2">Park Joon</td>
                              <td className="px-2 py-2 text-[#688381]">joon@example.com</td>
                              <td className="px-2 py-2">user</td>
                              <td className="px-2 py-2 text-[#b7a7a3]">false</td>
                            </tr>
                            <tr className="border-b border-[#eef5f4] bg-[#fffaf0]">
                              <td className="px-2 py-2">4</td>
                              <td className="px-2 py-2">Choi Yuna</td>
                              <td className="px-2 py-2 text-[#688381]">yuna@example.com</td>
                              <td className="px-2 py-2">editor</td>
                              <td className="px-2 py-2 text-[#3f7f7a]">true</td>
                            </tr>
                            <tr>
                              <td className="px-2 py-2">5</td>
                              <td className="px-2 py-2">정서연</td>
                              <td className="px-2 py-2 text-[#688381]">seoyeon@example.com</td>
                              <td className="px-2 py-2">user</td>
                              <td className="px-2 py-2 text-[#3f7f7a]">true</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#e3eeec] bg-[#fbfefd] px-3 py-2 text-[10px] text-[#7a918f]">
                        <span>준비됨 · PK: id</span>
                        <span className="text-[#5b9b96]">셀 더블클릭으로 편집</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-[#6f8684]">실제 SnapSQL UI 흐름을 반영한 목업 (더미 데이터)</p>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-[#5b9b96]">FEATURES</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1f2d2c] sm:text-3xl">
              속도와 편집 경험에 집중한 핵심 설계
            </h2>
            <p className="mt-2 text-sm text-[#5a706d] sm:text-base">
              일상적인 데이터 확인, 셀 수정, SQL 실행 과정에서 병목과 불필요한 복잡함을 줄이도록 구성했습니다.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map((item) => (
              <div key={item.title} className="rounded-xl border border-[#d7e8e5] bg-white p-6 shadow-sm">
                <div className="mb-4 h-2 w-10 rounded-full bg-[#5b9b96]" />
                <h3 className="text-lg font-semibold text-[#1f2d2c]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5a706d]">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="databases" className="border-y border-[#d7e8e5] bg-white py-16">
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-sm font-semibold tracking-wide text-[#5b9b96]">SUPPORTED DATABASES</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1f2d2c] sm:text-3xl">지원 데이터베이스</h2>
            <p className="mt-2 text-sm text-[#5a706d] sm:text-base">
              어댑터 인터페이스를 통해 주요 관계형 데이터베이스를 하나의 워크플로우로 연결합니다.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-[#d7e8e5] bg-[#f7fbfa] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#5b9b96]">Primary Dialect</div>
                <div className="mt-1 text-xl font-bold text-[#1f2d2c]">PostgreSQL</div>
                <p className="mt-2 text-sm text-[#5a706d]">스키마·테이블·컬럼·기본키 메타데이터 조회, 파라미터화 쿼리 실행, CRUD 반영을 지원합니다.</p>
              </div>

              <div className="rounded-xl border border-[#d7e8e5] bg-[#f7fbfa] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6a807d]">Adapter</div>
                <div className="mt-1 text-xl font-bold text-[#1f2d2c]">MariaDB</div>
                <p className="mt-2 text-sm text-[#5a706d]">동일한 연결 관리·탐색 트리·결과 그리드 흐름으로 MariaDB 인스턴스에 연결하고 쿼리를 실행합니다.</p>
              </div>

              <div className="rounded-xl border border-[#d7e8e5] bg-[#f7fbfa] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6a807d]">Adapter</div>
                <div className="mt-1 text-xl font-bold text-[#1f2d2c]">H2 Database</div>
                <p className="mt-2 text-sm text-[#5a706d]">로컬 개발 및 테스트 환경의 H2 데이터베이스를 공통 어댑터 계층으로 통합 관리합니다.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="architecture" className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-[#5b9b96]">ARCHITECTURE</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1f2d2c] sm:text-3xl">
              Electron + 바닐라 TypeScript 아키텍처
            </h2>
            <p className="mt-2 text-sm text-[#5a706d] sm:text-base">
              렌더러의 직접 DOM 제어와 메인 프로세스의 DB 실행 계층을 명확히 분리했습니다.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {ARCHITECTURE_LAYERS.map((block, index) => (
              <div
                key={block.layer}
                className="flex flex-col gap-3 rounded-xl border border-[#d7e8e5] bg-white p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="sm:min-w-72">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#edf7f6] text-xs font-bold text-[#3f7f7a]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#1f2d2c]">{block.layer}</h3>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-[#5a706d]">{block.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="rounded-2xl border border-[#cfe3e0] bg-[#edf7f6] px-6 py-8 sm:flex sm:items-center sm:justify-between sm:px-8">
            <div>
              <h2 className="text-xl font-bold text-[#1f2d2c]">가볍고 빠른 DB 작업 흐름을 SnapSQL로</h2>
              <p className="mt-2 text-sm text-[#5a706d]">데이터 조회부터 셀 편집, SQL 실행까지 한 화면에서 자연스럽게 이어집니다.</p>
            </div>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex rounded-lg bg-[#2f6662] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#275552] sm:mt-0"
            >
              GitHub에서 보기
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#d7e8e5] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-sm text-[#5a706d] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Image src="/snapsql_logo.svg" alt="SnapSQL" width={20} height={20} />
            <span className="font-semibold text-[#1f2d2c]">SnapSQL</span>
            <span>· Fast &amp; Direct Multi-DB Client</span>
          </div>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-[#3f7f7a] hover:underline">
            {GITHUB_URL}
          </a>
        </div>
      </footer>
    </div>
  );
}
