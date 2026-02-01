import gdgLogoImage from "@assets/QR_Codes_-_1_1769787786812.png";

export function GDGLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <img 
      src={gdgLogoImage} 
      alt="GDG on Campus BNU" 
      className={className}
      style={{ objectFit: 'contain' }}
    />
  );
}

export function GoogleColors() {
  return (
    <div className="flex gap-1">
      <span className="h-2 w-2 rounded-full bg-[#4285F4]" />
      <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
      <span className="h-2 w-2 rounded-full bg-[#FBBC05]" />
      <span className="h-2 w-2 rounded-full bg-[#34A853]" />
    </div>
  );
}
