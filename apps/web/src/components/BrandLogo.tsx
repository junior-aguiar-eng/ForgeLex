/** Identidade oficial da Mesa 21.2.6. O símbolo inline também funciona no leitor MCP isolado. */
export function ForgeMark() {
  return (
    <svg className="forge-mark" viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
      <path d="M4 36C9 27 7 14 16 7C21 3 29 4 38 3C34 11 29 13 21 13C16 13 13 16 11 20C16 16 22 16 30 16C27 22 23 24 17 24C12 24 12 33 4 36Z" />
      <path className="nib" d="M13 36C16 33 16 28 20 27C22 26 24 26 27 25C23 31 20 34 13 36Z" />
    </svg>
  );
}

export const LOGO_SRC = '/brand/forgelex-logo.svg';
export const SYMBOL_SRC = '/brand/forgelex-simbolo.svg';

/** Proporção do desenho (largura / altura do viewBox), para reservar o espaço antes de a imagem carregar. */
const LOGO_RATIO = 167 / 40;

export function BrandLogo({
  height = 30,
  className = '',
  alt = '',
}: {
  height?: number;
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      height={height}
      width={Math.round(height * LOGO_RATIO)}
      className={`block shrink-0 ${className}`}
      style={{ height, width: 'auto' }}
    />
  );
}

export function BrandSymbol({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <img src={SYMBOL_SRC} alt="" width={size} height={size} className={`block shrink-0 ${className}`} />;
}
