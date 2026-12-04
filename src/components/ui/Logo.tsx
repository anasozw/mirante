import Image from "next/image";
import Link from "next/link";

type Props = {
  /** Altura em px. */
  altura: number;
  className?: string;
  aoClicar?: () => void;
};

/** Logo Bullio com link para a home. Uma versão por tema; o CSS (globals.css) mostra só a certa. */
export function Logo({ altura, className = "", aoClicar }: Props) {
  const largura = Math.round((altura * 357) / 96);
  return (
    <Link href="/" onClick={aoClicar} className={`flex w-fit items-center ${className}`}>
      <Image
        src="/marca/bullio-logo-fundo-claro.svg"
        alt="Bullio"
        width={largura}
        height={altura}
        unoptimized
        priority
        className="logo-claro w-auto"
        style={{ height: altura }}
      />
      <Image
        src="/marca/bullio-logo-fundo-escuro.svg"
        alt="Bullio"
        width={largura}
        height={altura}
        unoptimized
        priority
        className="logo-escuro w-auto"
        style={{ height: altura }}
      />
    </Link>
  );
}
