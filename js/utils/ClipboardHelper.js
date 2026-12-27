export class ClipboardHelper {
    static async copiar(texto) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(texto);
                return true;
            }
            catch {
                // Continua para o fallback compatível com navegadores internos (ex.: Instagram/TikTok).
            }
        }
        try {
            const textarea = document.createElement('textarea');
            textarea.value = texto;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'fixed';
            textarea.style.left = '-9999px';
            textarea.style.top = '0';
            document.body.appendChild(textarea);
            textarea.select();
            textarea.setSelectionRange(0, texto.length);
            const sucesso = document.execCommand('copy');
            document.body.removeChild(textarea);
            return sucesso;
        }
        catch {
            return false;
        }
    }
}
