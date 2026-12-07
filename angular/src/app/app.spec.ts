import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { App } from './app';
import { CoinData, CoinGeckoService } from './crypto/coingecko.service';
import { CryptoError, FAVORITES_KEY, toCoin, toDetail, toPoints } from './crypto/crypto';
import { rawChart, rawDetail, rawMarket } from './crypto/fixtures';

const coins = [
  rawMarket(),
  rawMarket({ id: 'ethereum', symbol: 'eth', name: 'Ethereum', current_price: 15000.5, market_cap_rank: 2, price_change_percentage_24h: -3.2 }),
  rawMarket({ id: 'solana', symbol: 'sol', name: 'Solana', current_price: 700, market_cap_rank: 7, price_change_percentage_24h: 0 }),
].map(toCoin);

const coinData: CoinData = { detail: toDetail(rawDetail), points: toPoints(rawChart) };

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let element: HTMLElement;
  const api = { getMarkets: vi.fn(), searchCoins: vi.fn(), getCoin: vi.fn() };

  const rows = () => Array.from(element.querySelectorAll('[data-testid=coin-row]'));
  const text = () => element.textContent ?? '';
  function button(label: string | RegExp): HTMLButtonElement {
    const found = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find((b) => {
      const name = b.getAttribute('aria-label') ?? b.textContent?.trim() ?? '';
      return typeof label === 'string' ? name === label : label.test(name);
    });
    if (!found) throw new Error(`Botão ${label} não encontrado`);
    return found;
  }
  async function click(target: HTMLElement) {
    target.click();
    await fixture.whenStable();
  }
  async function type(value: string) {
    const input = element.querySelector<HTMLInputElement>('#busca')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }
  async function createApp() {
    fixture = TestBed.createComponent(App);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    Object.values(api).forEach((fn) => fn.mockReset());
    api.getMarkets.mockReturnValue(of(coins));
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: CoinGeckoService, useValue: api }],
    }).compileComponents();
  });

  it('carrega o top 50 com preço em reais e variação', async () => {
    await createApp();
    expect(rows()).toHaveLength(3);
    expect(rows()[0].textContent).toMatch(/R\$\s268\.510,00/);
    expect(rows()[0].textContent).toContain('+6,45%');
    expect(rows()[1].textContent).toContain('-3,20%');
    expect(text()).toContain('Atualizado às');
    expect(api.getMarkets).toHaveBeenCalledWith(undefined);
  });

  it('mostra erro e tenta de novo', async () => {
    api.getMarkets.mockReturnValueOnce(throwError(() => new Error('offline'))).mockReturnValueOnce(of(coins));
    await createApp();
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Verifique sua conexão');
    await click(button('Tentar novamente'));
    expect(rows()).toHaveLength(3);
  });

  it('explica quando a API limita as consultas', async () => {
    api.getMarkets.mockReturnValueOnce(throwError(() => new CryptoError('rate-limit')));
    await createApp();
    expect(element.querySelector('[role=alert]')?.textContent).toContain('limitou as consultas');
  });

  it('filtra a lista pelo nome ou símbolo', async () => {
    await createApp();
    await type('SOL');
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Solana');
  });

  it('procura em todas as moedas quando a lista não tem e abre o resultado', async () => {
    api.searchCoins.mockReturnValue(of([{ id: 'pepe', name: 'Pepe', symbol: 'PEPE', rank: 30, thumb: 'p.png' }]));
    api.getCoin.mockReturnValue(of(coinData));
    await createApp();

    await type('pepe');
    expect(text()).toContain('Nenhuma moeda da lista combina com "pepe".');
    await click(button('Procurar em todas as moedas'));
    expect(api.searchCoins).toHaveBeenCalledWith('pepe');

    await click(button(/Pepe/));
    expect(api.getCoin).toHaveBeenCalledWith('pepe');
  });

  it('abre os detalhes com o gráfico de 7 dias e volta', async () => {
    api.getCoin.mockReturnValue(of(coinData));
    await createApp();
    await click(button(/Bitcoin.*ver detalhes/));

    const title = element.querySelector('h2');
    expect(title?.textContent).toContain('Bitcoin');
    expect(document.activeElement).toBe(title);
    expect(element.querySelector('[data-testid=detail-price]')?.textContent).toMatch(/R\$\s268\.072,00/);
    expect(element.querySelector('[data-testid=chart]')?.getAttribute('aria-label')).toContain('variação de +10,00%');
    expect(text()).toContain('Recorde histórico');
    expect(element.querySelector('a[href="http://www.bitcoin.org"]')?.textContent).toContain('Site oficial');

    await click(button('← Voltar para a lista'));
    expect(rows()).toHaveLength(3);
  });

  it('mostra erro quando o detalhe falha', async () => {
    api.getCoin.mockReturnValue(throwError(() => new CryptoError('not-found')));
    await createApp();
    await click(button(/Bitcoin.*ver detalhes/));
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Não encontramos essa moeda.');
  });

  it('favorita, salva no localStorage e mostra na aba de favoritas', async () => {
    await createApp();
    await click(button('Favoritar Solana'));
    expect(button('Remover Solana das favoritas').getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(['solana']);

    api.getMarkets.mockReturnValueOnce(of([coins[2]]));
    await click(button('Favoritas (1)'));
    expect(api.getMarkets).toHaveBeenLastCalledWith(['solana']);
    expect(rows()).toHaveLength(1);

    await click(button('Remover Solana das favoritas'));
    expect(rows()).toHaveLength(0);
    expect(element.querySelector('[data-testid=no-favorites]')).not.toBeNull();
  });

  it('atualiza as cotações pelo botão', async () => {
    await createApp();
    await click(button('Atualizar'));
    expect(api.getMarkets).toHaveBeenCalledTimes(2);
    expect(rows()).toHaveLength(3);
  });
});
