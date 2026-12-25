const $=id=>document.getElementById(id);
let data={},loaded=false,gagal='',tab=location.hash==='#bob'?'bob':'busana';
function el(t,x,c){const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e}
function render(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
  const isi=data[tab]||[];
  $('status').hidden=loaded&&!gagal&&isi.length>0;
  if(loaded)$('status').textContent=gagal||'Belum ada barang di menu ini.';
  $('list').replaceChildren(...isi.map(card));
}
function card(it){
  const a=el('article'),box=el('div');
  if(it.foto){const f=el('img');f.src=it.foto;f.alt=it.judul||'';a.append(f)}
  box.append(el('h2',it.judul));
  if(it.harga)box.append(el('strong',it.harga));
  box.append(el('p',it.keterangan));
  const wa=String(data.wa||'').replace(/\D/g,'').replace(/^0/,'62');
  if(wa){
    const beli=el('a','Beli via WhatsApp','btn');
    beli.href='https://wa.me/'+wa+'?text='+encodeURIComponent('Halo, saya mau beli '+it.judul+(it.harga?' ('+it.harga+')':''));
    box.append(beli);
  }
  a.append(box);return a;
}
function pas(){
  const l=$('login'),p=$('panggung');if(l.hidden)return;
  p.style.height=p.style.transform='';
  const s=l.clientHeight/p.offsetHeight;
  if(s<1)p.style.transform='scale('+s+')';else p.style.height=l.clientHeight+'px';
}
$('enter').onclick=()=>{
  $('login').hidden=true;$('load').hidden=false;
  const mulai=Date.now();
  (function tunggu(){
    const lama=Date.now()-mulai;
    if(lama<1600||(!loaded&&lama<6000))return setTimeout(tunggu,100);
    $('load').hidden=true;$('app').hidden=false;render();
  })();
};
function repo(){
  if(!location.hostname.endsWith('.github.io'))return data.repo||'';
  const seg=location.pathname.split('/')[1];
  return location.hostname.split('.')[0]+'/'+(seg&&!seg.endsWith('.html')?seg:location.hostname);
}
let token='',sha,toko,lama=null;
try{token=localStorage.getItem('bud_token')||''}catch(e){}
function layar(id){['login','undang','dash','app'].forEach(x=>$(x).hidden=x!==id);scrollTo(0,0);if(id==='login')pas()}
async function api(path,opt={}){
  const r=await fetch('https://api.github.com/repos/'+repo()+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
  if(!r.ok)throw r.status;
  return r.json();
}
async function muat(){
  try{
    const f=await api('/contents/produk.json');sha=f.sha;
    toko=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\n/g,'')),c=>c.charCodeAt(0))));
  }catch(e){if(e!==404)throw e;sha=undefined;toko={wa:''}}
  toko.busana||=[];toko.bob||=[];
}
function b64(t){let b='';new TextEncoder().encode(t).forEach(c=>b+=String.fromCharCode(c));return btoa(b)}
async function ubah(fn){
  $('dmsg').textContent='Menyimpan…';
  try{
    await muat();await fn();
    const r=await api('/contents/produk.json',{method:'PUT',body:JSON.stringify({message:'update toko',content:b64(JSON.stringify(toko,null,2)),sha})});
    sha=r.content.sha;data=toko;gambar();render();
    $('dmsg').textContent='Tersimpan. Pembeli melihatnya beberapa menit lagi.';return true;
  }catch(e){$('dmsg').textContent='Gagal menyimpan ('+(e.message||e)+'). Coba lagi.';return false}
}
function gambar(){
  $('sBusana').textContent=toko.busana.length;$('sBob').textContent=toko.bob.length;
  $('sAll').textContent=toko.busana.length+toko.bob.length;
  if(document.activeElement!==$('wa'))$('wa').value=toko.wa||'';
  $('rak').replaceChildren(...['busana','bob'].flatMap(m=>toko[m].map(it=>{
    const d=el('div','','baris'),e=el('button','Ubah','btn alt'),h=el('button','Hapus','btn alt');
    if(it.foto){const f=el('img');f.src='https://raw.githubusercontent.com/'+repo()+'/HEAD/'+it.foto;f.alt='';d.append(f)}
    d.append(el('span',it.judul+' · '+(m==='bob'?'Bob':'Busana')+(it.harga?' · '+it.harga:'')),e,h);
    e.onclick=()=>{lama={m,teks:JSON.stringify(it),foto:it.foto};$('menu').value=m;$('judul').value=it.judul||'';$('harga').value=it.harga||'';$('ket').value=it.keterangan||'';$('simpan').textContent='Simpan perubahan';$('urung').hidden=false;$('fb').scrollIntoView()};
    h.onclick=()=>{
      if(h.textContent==='Hapus'){h.textContent='Yakin?';return}
      const teks=JSON.stringify(it);
      ubah(()=>{toko[m]=toko[m].filter(x=>JSON.stringify(x)!==teks)});
    };
    return d;
  })));
}
function kosong(){lama=null;$('fb').reset();$('simpan').textContent='Tambah barang';$('urung').hidden=true}
async function kecil(file){
  const b=await createImageBitmap(file),k=Math.min(1,900/Math.max(b.width,b.height)),c=document.createElement('canvas');
  c.width=b.width*k;c.height=b.height*k;
  c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.85).split(',')[1];
}
async function cekAdmin(){if(!(await api('')).permissions?.push)throw 403}
async function bukaDash(){
  await cekAdmin();await muat();kosong();gambar();layar('dash');
}
$('adm').onclick=async()=>{
  await siap;
  if(!token){$('admmsg').textContent='Admin sudah full';pas();return}
  $('admmsg').textContent='Memeriksa…';
  try{await bukaDash();$('admmsg').textContent=''}
  catch(e){$('admmsg').textContent=e===401?'Token ditolak. Buka link undangan lagi.':e===403||e===404?'Admin sudah full':'Belum bisa terhubung. Coba lagi.';pas()}
};
async function cekLink(){
  if(location.hash!=='#undang')return;
  await siap;
  $('terima').href='https://github.com/'+repo()+'/invitations';
  layar('undang');
}
$('aktif').onclick=async()=>{
  token=$('tok').value.trim();$('umsg').textContent='Memeriksa…';
  try{
    await bukaDash();
    try{localStorage.setItem('bud_token',token)}catch(e){}
    $('tok').value='';$('umsg').textContent='';history.replaceState(null,'',location.pathname);
  }catch(e){token='';$('umsg').textContent=e===403?'Admin sudah full':'Token tidak bisa dipakai. Pastikan undangan sudah diterima.'}
};
$('batal').onclick=()=>{history.replaceState(null,'',location.pathname);layar('login')};
$('lihat').onclick=()=>{layar('app');render()};
$('lupa').onclick=()=>{token='';try{localStorage.removeItem('bud_token')}catch(e){}layar('login')};
$('invite').onclick=()=>{
  $('link').value=location.href.split('#')[0]+'#undang';$('inv').hidden=false;$('link').select();
  $('kolab').href='https://github.com/'+repo()+'/settings/access';
  navigator.clipboard?.writeText($('link').value).catch(()=>{});
};
$('urung').onclick=kosong;
$('fwa').onsubmit=e=>{e.preventDefault();const wa=$('wa').value.replace(/\D/g,'').replace(/^0/,'62');ubah(()=>{toko.wa=wa})};
$('fb').onsubmit=async e=>{
  e.preventDefault();$('simpan').disabled=true;
  const old=lama,m=$('menu').value,file=$('foto').files[0];
  const it={judul:$('judul').value.trim(),harga:$('harga').value.trim(),keterangan:$('ket').value.trim(),foto:old?.foto||''};
  const ok=await ubah(async()=>{
    if(file){const nama='foto-'+Date.now()+'.jpg';await api('/contents/'+nama,{method:'PUT',body:JSON.stringify({message:'foto',content:await kecil(file)})});it.foto=nama}
    let i=-1;
    if(old){i=toko[old.m].findIndex(x=>JSON.stringify(x)===old.teks);if(i>=0)toko[old.m].splice(i,1)}
    if(i>=0&&old.m===m)toko[m].splice(i,0,it);else toko[m].unshift(it);
  });
  if(ok)kosong();
  $('simpan').disabled=false;
};
$('out').onclick=()=>{$('app').hidden=true;$('login').hidden=false;scrollTo(0,0);pas()};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.tab});
addEventListener('hashchange',()=>{cekLink();tab=location.hash==='#bob'?'bob':'busana';render()});
addEventListener('resize',pas);addEventListener('load',pas);document.fonts.ready.then(pas);pas();
const siap=fetch('produk.json',{cache:'no-store'})
  .then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{data=d})
  .catch(()=>{gagal='produk.json belum ada atau salah ketik. Cek koma dan tanda kutipnya.'})
  .finally(()=>{loaded=true;render()});
cekLink();
