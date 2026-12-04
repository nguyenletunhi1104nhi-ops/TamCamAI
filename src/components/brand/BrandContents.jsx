import TamCamMascot from "./TamCamMascot";

export default function BrandContents() {
  return <>
    <TamCamMascot size="nav" alt="TamCam AI" />
    <div>
      <p className="text-xl font-extrabold tracking-tight">TamCam <span className="text-pink-500">AI</span></p>
      <p className="text-xs text-gray-500 mt-0.5">Trợ lý học tập & công việc</p>
    </div>
  </>;
}
