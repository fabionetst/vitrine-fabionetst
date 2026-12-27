const SVG_NS = 'http://www.w3.org/2000/svg';

type FormaSvg =
  | { tag: 'circle'; attrs: Record<string, string> }
  | { tag: 'path'; attrs: Record<string, string> }
  | { tag: 'rect'; attrs: Record<string, string> };

export class Icones {
  private static criarSvg(
    tamanho: number,
    strokeWidth: number,
    formas: readonly FormaSvg[],
  ): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(tamanho));
    svg.setAttribute('height', String(tamanho));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    for (const forma of formas) {
      const el = document.createElementNS(SVG_NS, forma.tag);
      for (const [chave, valor] of Object.entries(forma.attrs)) {
        el.setAttribute(chave, valor);
      }
      svg.appendChild(el);
    }

    return svg;
  }

  public static busca(tamanho = 18): SVGSVGElement {
    return Icones.criarSvg(tamanho, 2, [
      { tag: 'circle', attrs: { cx: '11', cy: '11', r: '8' } },
      { tag: 'path', attrs: { d: 'm21 21-4.3-4.3' } },
    ]);
  }

  public static fechar(tamanho = 16): SVGSVGElement {
    return Icones.criarSvg(tamanho, 2.2, [
      { tag: 'path', attrs: { d: 'M18 6 6 18' } },
      { tag: 'path', attrs: { d: 'm6 6 12 12' } },
    ]);
  }

  public static copiar(tamanho = 16): SVGSVGElement {
    return Icones.criarSvg(tamanho, 2, [
      { tag: 'rect', attrs: { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' } },
      {
        tag: 'path',
        attrs: { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' },
      },
    ]);
  }

  public static check(tamanho = 16): SVGSVGElement {
    return Icones.criarSvg(tamanho, 2.5, [
      { tag: 'path', attrs: { d: 'M20 6 9 17l-5-5' } },
    ]);
  }

  public static linkExterno(tamanho = 16): SVGSVGElement {
    return Icones.criarSvg(tamanho, 2, [
      { tag: 'path', attrs: { d: 'M15 3h6v6' } },
      { tag: 'path', attrs: { d: 'M10 14 21 3' } },
      {
        tag: 'path',
        attrs: { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' },
      },
    ]);
  }

  public static imagem(tamanho = 28): SVGSVGElement {
    return Icones.criarSvg(tamanho, 1.6, [
      { tag: 'rect', attrs: { width: '18', height: '18', x: '3', y: '3', rx: '2', ry: '2' } },
      { tag: 'circle', attrs: { cx: '9', cy: '9', r: '2' } },
      { tag: 'path', attrs: { d: 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21' } },
    ]);
  }

  public static alerta(tamanho = 30): SVGSVGElement {
    return Icones.criarSvg(tamanho, 1.8, [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'path', attrs: { d: 'M12 8v4' } },
      { tag: 'path', attrs: { d: 'M12 16h.01' } },
    ]);
  }
}
