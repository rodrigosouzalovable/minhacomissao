import { describe, expect, it } from 'vitest';
import { canAccessInvestments, INVESTMENT_OWNER_ID, compound, positionSize, realReturn, practicePortfolio, type PracticeTrade } from './investmentMath';

describe('área de estudos exclusiva e sem operações reais',()=>{
  it('permite somente o dono com papel administrativo resolvido',()=>{
    expect(canAccessInvestments(INVESTMENT_OWNER_ID,true)).toBe(true);
    expect(canAccessInvestments(INVESTMENT_OWNER_ID,false)).toBe(false);
    expect(canAccessInvestments('outro-admin',true)).toBe(false);
    expect(canAccessInvestments(undefined,true)).toBe(false);
  });
});
describe('simulações educativas',()=>{
  it('reinveste juros anuais equivalentes sem aportes',()=>{
    expect(compound(1000,0,10,2).balance).toBeCloseTo(1210,8);
  });
  it('considera aportes no fim do mês, inclusive taxa zero',()=>{
    expect(compound(1000,100,0,2).balance).toBeCloseTo(3400,8);
    const r=Math.pow(1.1,1/12)-1;
    expect(compound(1000,100,10,1).balance).toBeCloseTo(1100+100*((1+r)**12-1)/r,8);
  });
  it('permite cenários de perda e rejeita números ou prazos inválidos',()=>{
    expect(compound(1000,0,-10,1).balance).toBeCloseTo(900,8);
    expect(()=>compound(1000,0,NaN,1)).toThrow();
    expect(()=>compound(1000,0,10,1.5)).toThrow();
  });
  it('limita unidades pelo orçamento de perda e pelo dinheiro, sem alavancagem',()=>{
    expect(positionSize(10000,0.5,20,18,5)).toEqual({units:22,budget:50,invested:445,estimatedLoss:49});
    expect(positionSize(100,100,20,19,0).units).toBe(5);
    expect(positionSize(100,1,20,18,5).units).toBe(0);
    expect(()=>positionSize(100,1,20,20,0)).toThrow();
  });
  it('desconta imposto apenas do ganho e calcula poder de compra',()=>{
    expect(realReturn(10,15,0.5,5).net).toBe(8);
    expect(realReturn(10,15,0.5,5).real).toBeCloseTo(2.857142857,7);
    expect(realReturn(-10,15,0,0).net).toBe(-10);
  });
});
const buy:PracticeTrade={id:1,side:'buy',asset:'EMPRESA-A',units:10,price:20,fee:5};
describe('carteira com preços manuais e dinheiro fictício',()=>{
  it('debita compras e credita vendas com custos e resultado realizado',()=>{
    const result=practicePortfolio(10000,[buy,{...buy,id:2,side:'sell',price:18,fee:3}]);
    expect(result.cash).toBe(9972);
    expect(result.realized).toBe(-28);
    expect(result.positions['EMPRESA-A'].units).toBe(0);
  });
  it('não permite saldo negativo, venda a descoberto ou quantidades inválidas',()=>{
    expect(()=>practicePortfolio(100,[buy])).toThrow('Saldo fictício insuficiente');
    expect(()=>practicePortfolio(10000,[{...buy,side:'sell'}])).toThrow('não tem');
    expect(()=>practicePortfolio(10000,[{...buy,units:1.5}])).toThrow();
  });
  it('calcula custo médio e realiza apenas a parcela vendida',()=>{
    const r=practicePortfolio(1000,[{...buy,fee:0},{...buy,id:2,units:10,price:30,fee:0},{...buy,id:3,side:'sell',units:5,price:40,fee:0}]);
    expect(r.positions['EMPRESA-A']).toEqual({units:15,cost:375});
    expect(r.realized).toBe(75);
    expect(r.cash).toBe(700);
  });
});