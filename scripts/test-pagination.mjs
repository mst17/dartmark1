import test from 'node:test';
import assert from 'node:assert/strict';
import { getPagination, pageNumbers, PAGE_SIZES, paginationQuery } from '../lib/pagination.ts';
const query = text => new URLSearchParams(text);

test('all requested catalogue sizes and page sizes', () => {
  for (const total of [0,1,24,25,96,97,137]) {
    for (const size of PAGE_SIZES) {
      const count=Math.ceil(total/size);
      for(let page=1;page<=Math.max(1,count);page++) {
        const result=getPagination(query(`page=${page}&pageSize=${size}`),total);
        assert.equal(result.page,page);assert.equal(result.pageCount,count);
        assert.equal(result.start,total?(page-1)*size+1:0);
        assert.equal(result.end,Math.min(page*size,total));
        assert.equal(Array.from({length:total}).slice(result.offset,result.offset+size).length,result.end-(result.start||1)+1);
      }
      assert.equal(getPagination(query(`page=999&pageSize=${size}`),total).page,Math.max(1,count));
      assert.equal(getPagination(query(`page=1&pageSize=${size}`),total).page,1);
    }
  }
});
test('invalid/duplicate parameters and catalogue shrinkage', () => {
  for(const value of ['0','-1','1.5','NaN','Infinity','1e2','9007199254740993','','hello']) assert.equal(getPagination(query(`page=${value}`),137).page,1);
  for(const value of ['0','1','13','25','12.0','', 'hello']) assert.equal(getPagination(query(`pageSize=${value}`),137).pageSize,12);
  assert.equal(getPagination(query('page=2&page=3&pageSize=24&pageSize=48'),137).page,1);
  assert.equal(getPagination(query('page=2&page=3&pageSize=24&pageSize=48'),137).pageSize,12);
  assert.equal(getPagination(query('page=12&pageSize=12'),25).page,3);
  assert.equal(getPagination(query('page=12&pageSize=12'),0).page,1);
  assert.equal(paginationQuery(2,24),'?page=2&pageSize=24');
});
test('bounded, ordered page windows with first/last/current pages', () => {
  for(let count=1;count<=200;count++)for(let page=1;page<=count;page++) {
    const numbers=pageNumbers(page,count);
    assert.ok(numbers.length<=7,JSON.stringify({page,count,numbers}));
    const numeric=numbers.filter(n=>typeof n==='number');
    assert.ok(numeric.includes(page));assert.equal(numeric[0],1);assert.equal(numeric.at(-1),count);
    assert.equal(new Set(numeric).size,numeric.length);
    assert.deepEqual(numeric,[...numeric].sort((a,b)=>a-b));
  }
  assert.deepEqual(pageNumbers(1,0),[]);
});
