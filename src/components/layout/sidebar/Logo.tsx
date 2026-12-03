import logoImg from '../../../assets/logo.png';

interface LogoProps {
  className?: string;
}

export const Logo = ({ className = '' }: LogoProps) => {
  return (
    <div className={`mx-auto flex items-center justify-center overflow-hidden w-[180px] h-[97px] min-w-[180px] min-h-[97px] bg-white shrink-0 ${className}`}>
      <div className="flex items-center justify-center w-full h-full px-6 py-3">
        <img
          src={logoImg}
          alt="404 IsNotFound Logo"
          className="h-full w-full object-contain select-none"
        />
      </div>
    </div>
  );
};
