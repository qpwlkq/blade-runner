// Only historic board positions are encoded. No engines, network requests, or player input.
// DeepMind Challenge Match 2016-03-10, game 2, first 37 moves, SGF top-left origin.
// Cross-checked against https://homepages.cwi.nl/~aeb/go/games/games/AlphaGo/LeeSedol/2.sgf
// The first capture occurs later, so each prefix is itself a complete position.
export const goMoves='pd dp cd qp op oq nq pq cn fq mp qn ic dj po qo cp cq bq co bp bo do bn dq ep dr cm jp cg ed qf qe pf nd pi oj'
 .split(' ').map((v,i)=>({x:v.charCodeAt(0)-97,y:v.charCodeAt(1)-97,black:i%2===0}))
export const goNotation=({x,y})=>'ABCDEFGHJKLMNOPQRST'[x]+(19-y)

// New York 1997-05-11, game 6. One entry per half-move. Each pair is a square, including the rook in castling.
const shifts='e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 b8d7 e4g5 g8f6 f1d3 e7e6 g1f3 h7h6 g5e6 d8e7 e1g1h1f1 f7e6 d3g6 e8d8 c1f4 b7b5 a2a4 c8b7 f1e1 f6d5 f4g3 d8c8 a4b5 c6b5 d1d3 b7c6 g6f5 e6f5 e1e7 f8e7 c2c4'.split(' ')
export const chessMoves=shifts.map(s=>s.match(/.{2}/g))
export const cols='abcdefgh'
export function chessState(steps){
 const a={}
 const file='rnbqkbnr'
 for(let i=0;i<8;i++){
  const f=cols[i]
  a[f+1]=file[i].toUpperCase();a[f+2]='P'
  a[f+7]='p';a[f+8]=file[i]
 }
 for(const m of chessMoves.slice(0,steps))for(let j=0;j<m.length;j+=2){
  a[m[j+1]]=a[m[j]];delete a[m[j]]
 }
 return a
}
