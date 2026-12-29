import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConnectionsScreen } from './ConnectionsScreen';

describe('central de conexão', () => {
  it('orienta o advogado sem afirmar uma conexão que ainda não foi verificada', () => {
    const markup = renderToStaticMarkup(React.createElement(ConnectionsScreen));

    expect(markup).toContain('Conectar o ForgeLex ao ChatGPT ou Claude');
    expect(markup).toContain('ChatGPT');
    expect(markup).toContain('Claude');
    expect(markup).toContain('Dados da conexão');
    expect(markup).toContain('URL do servidor MCP');
    expect(markup).toContain('Aplicativos autorizados');
    expect(markup).toContain('Privacidade da conexão MCP');
    expect(markup).not.toContain('>Conectado<');
  });
});
