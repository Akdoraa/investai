import { Badge } from "@/components/ui/badge";

export const Cover = (): JSX.Element => {
  return (
    <main className="relative w-screen h-screen overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/figmaAssets/cover.png)" }}
      />

      <div className="relative z-10 flex flex-col h-full p-8 lg:p-12">
        <header className="flex items-center gap-2 mb-8">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">Q</span>
            </div>
            <span className="text-white font-bold text-xl">QPay</span>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-between">
          <div className="flex flex-col gap-8 max-w-md">
            <div>
              <h1 className="text-white text-5xl lg:text-6xl font-bold leading-tight">
                Digital Wallet
                <br />
                Finance App
              </h1>
            </div>

            <div className="flex flex-col gap-4">
              <Badge className="w-fit bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 text-base rounded-full">
                100+ Screens
              </Badge>

              <div className="w-8 h-8">
                <svg
                  viewBox="0 0 38 57"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M19 0L0 11V33L19 44L38 33V11L19 0Z" fill="#F24E1E" />
                  <path d="M0 33L19 44V22L0 11V33Z" fill="#FF7262" />
                  <path d="M19 22V44L38 33V11L19 22Z" fill="#A259FF" />
                  <path d="M19 0L0 11L19 22L38 11L19 0Z" fill="#1ABCFE" />
                  <path d="M19 44L38 55V33L19 44Z" fill="#0ACF83" />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <div className="relative w-full max-w-4xl h-full flex items-center justify-center">
              <img
                src="/figmaAssets/cover.png"
                alt="App mockups showing Digital Wallet interface"
                className="w-full h-auto object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 text-right max-w-xs">
            <div>
              <p className="text-white text-2xl lg:text-3xl font-semibold">
                UX Scenarios
              </p>
            </div>
            <div>
              <p className="text-yellow-400 text-2xl lg:text-3xl font-bold">
                Global
              </p>
              <p className="text-white text-2xl lg:text-3xl font-semibold">
                Style Guide
              </p>
            </div>
            <div>
              <p className="text-yellow-400 text-2xl lg:text-3xl font-bold">
                Well
              </p>
              <p className="text-white text-2xl lg:text-3xl font-semibold">
                Organized
              </p>
            </div>
            <div>
              <p className="text-yellow-400 text-2xl lg:text-3xl font-bold">
                150+
              </p>
              <p className="text-white text-2xl lg:text-3xl font-semibold">
                Components
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
