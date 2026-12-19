function josDownloadInvoicePdf(button){
 try{
  const card=button&&button.closest('.jos-invoice-card');if(!card)return;
  const paid=card.classList.contains('is-paid'),data=card.dataset||{};
  const get=selector=>card.querySelector(selector)?.textContent?.trim()||'';
  const invoiceNo=get('.jos-invoice-number').replace(/^No\. Invoice:\s*/i,'')||'INV-'+(data.order||'JOS');
  const customer=data.customer||'-',address=data.address||'-',phone=data.phone||'-';
  const service=data.service||'Layanan JOS',description=data.description||'';
  const amount=Math.max(0,Number(data.total||0)),paidAmount=paid?amount:0,balance=Math.max(0,amount-paidAmount);
  const dateObj=new Date(data.invoiceDate||Date.now());
  const date=Number.isNaN(dateObj.getTime())?new Date().toLocaleDateString('id-ID'):dateObj.toLocaleDateString('id-ID',{day:'2-digit',month:'2-digit',year:'numeric'});
  const rupiah=n=>'Rp'+new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const logo='https://keuangan-jos.floot.app/_cdn/static/feba4c74-0495-49e2-b775-6e6aae22d190-jos-invoice-header-logo.jpg';
  const signature='https://keuangan-jos.floot.app/_cdn/static/41a90d44-ca02-464a-abef-0625f29ddbbb-jos-cap-ttd-perusahaan-asli.png';
  const w=window.open('','_blank','width=900,height=1100');if(!w){alert('Izinkan pop-up untuk mengunduh faktur PDF.');return;}
  const stamp=paid?'<div class="paid-stamp">Sudah Dibayar</div>':'';
  w.document.open();
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Faktur JOS ${esc(invoiceNo)}</title><style>
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff;color:#263244;font-family:Arial,Helvetica,sans-serif}
@page{size:A4;margin:0}
.page{position:relative;width:210mm;height:297mm;margin:0 auto;background:#fff;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.corner{position:absolute;right:0;top:0;width:58mm;height:58mm;background:#eaf1fa;clip-path:polygon(35% 0,100% 0,100% 100%)}
.corner:after{content:"";position:absolute;right:0;top:0;width:30mm;height:30mm;background:#1c4385;clip-path:polygon(48% 0,100% 0,100% 100%)}
.header{position:absolute;left:13.3mm;right:13.3mm;top:14.5mm;height:32mm;display:grid;grid-template-columns:29mm 1fr 45mm;column-gap:2.8mm;align-items:start;border-bottom:.3mm solid #cbd5e2}
.logo{width:27mm;height:27mm;object-fit:contain;display:block;margin:0}
.company{padding-top:1mm;line-height:1.48;font-size:8.6pt;color:#303946}
.company strong{display:block;font-size:11.2pt;line-height:1.25;font-weight:800;margin-bottom:1mm}
.doc-title{padding-top:2.8mm;text-align:right;font-size:25pt;line-height:1;font-weight:900;color:#05080d;white-space:nowrap}
.party{position:absolute;left:13.3mm;right:13.3mm;top:53.5mm;height:27mm;display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;font-size:8.8pt}
.party h3{font-size:8.7pt;margin:0 0 1mm;font-weight:800}
.recipient strong{display:block;font-size:9pt;margin-bottom:.8mm}
.recipient p{margin:0;line-height:1.5}
.meta{display:grid;grid-template-columns:31mm 4mm 1fr;row-gap:1.2mm;align-content:start}
.meta b{font-weight:800}.meta .value{text-align:right;white-space:nowrap}
.items{position:absolute;left:13.3mm;right:13.3mm;top:86.8mm;width:183.4mm;border-collapse:separate;border-spacing:0;font-size:8.8pt}
.items th{height:10mm;background:#1d4386;color:#fff;text-align:left;padding:2mm 2.4mm;font-weight:800;line-height:1.1}
.items th:first-child{border-radius:1.5mm 0 0 1.5mm}
.items th:last-child{border-radius:0 1.5mm 1.5mm 0}
.items th:nth-child(2),.items td:nth-child(2){text-align:center;width:19.5mm}
.items th:nth-child(3),.items td:nth-child(3){text-align:center;width:21.5mm}
.items th:nth-child(4),.items td:nth-child(4),.items th:nth-child(5),.items td:nth-child(5){text-align:right;width:26.5mm}
.items td{height:15.2mm;border-top:.25mm solid #aebdce;border-bottom:.25mm solid #aebdce;border-right:.25mm solid #aebdce;padding:2.2mm 2.4mm;vertical-align:middle;background:#f4f7fa}
.items td:first-child{border-left:.25mm solid #aebdce}
.item-main{font-weight:800;margin-bottom:.7mm}.item-sub{font-size:8.4pt}
.summary{position:absolute;right:13.3mm;top:119.5mm;width:75mm;font-size:9pt}
.sumrow{height:8.7mm;display:flex;justify-content:space-between;align-items:center;gap:4mm;padding:0 1.8mm;border-bottom:.2mm solid #dce2e9}
.sumrow b{font-weight:800}
.sumrow.final{height:9.5mm;background:#1d4386;color:#fff;border:0;border-radius:1.5mm;margin-top:.4mm;padding:0 3mm;font-size:9.5pt}
.paid-stamp{position:absolute;z-index:2;left:34mm;top:175mm;transform:rotate(-29deg);border:1.6mm solid #79c778;color:#68b75f;border-radius:5mm;padding:2.8mm 12mm;font-size:22pt;font-weight:800;opacity:.9;white-space:nowrap}
.footer{position:absolute;left:13.3mm;right:13.3mm;bottom:12mm;height:39mm;display:grid;grid-template-columns:1fr 91mm;column-gap:5mm;align-items:end}
.terms{font-size:8.2pt;line-height:1.48;color:#263244}
.terms strong{display:block;font-size:9pt;margin-bottom:1.5mm}
.terms b{display:block;margin-bottom:1mm}
.sign-wrap{width:91mm;height:39mm;display:flex;align-items:center;justify-content:flex-end}
.sign{max-width:91mm;max-height:39mm;width:auto;height:auto;object-fit:contain;display:block}
@media screen{body{background:#edf0f5;padding:12px 0}.page{box-shadow:0 3px 18px #0002}}
@media print{html,body{width:210mm;height:297mm;background:#fff}.page{margin:0;box-shadow:none;break-after:avoid-page}}
</style></head><body><main class="page"><div class="corner"></div>
<header class="header"><img class="logo" src="${logo}" alt="Logo JOS"><div class="company"><strong>JASA ORANG SURUHAN</strong>Jl caringin1 RT 03 RW 01 bedahan sawangan Depok<br>085775561441<br>admin@jasaorangsuruhan.my.id<br>www.jasaorangsuruhan.my.id<br>PT JOS KARYA NUSANTARA: 1000 0000 1240 4756</div><div class="doc-title">FAKTUR</div></header>
<section class="party"><div class="recipient"><h3>KEPADA</h3><strong>${esc(customer)}</strong><p>${esc(address)}<br>${esc(phone)}</p></div><div class="meta"><b>NO. FAKTUR</b><span>:</span><span class="value">${esc(invoiceNo)}</span><b>TANGGAL</b><span>:</span><span class="value">${esc(date)}</span><b>BATAS WAKTU</b><span>:</span><span class="value">Saat diterima</span><b>MATA UANG</b><span>:</span><span class="value">IDR</span></div></section>
<table class="items"><thead><tr><th>Deskripsi</th><th>KUANTITAS</th><th>Satuan</th><th>Harga</th><th>Jumlah</th></tr></thead><tbody><tr><td><div class="item-main">${esc(service)}</div><div class="item-sub">${esc(description)}</div></td><td>1</td><td>Mitra</td><td>${rupiah(amount)}</td><td>${rupiah(amount)}</td></tr></tbody></table>
<section class="summary"><div class="sumrow"><b>Jumlah total</b><b>1</b></div><div class="sumrow"><b>Subtotal</b><b>${rupiah(amount)}</b></div><div class="sumrow"><b>Total</b><b>${rupiah(amount)}</b></div><div class="sumrow"><b>Sudah Dibayar</b><b>${rupiah(paidAmount)}</b></div><div class="sumrow final"><b>SISA TAGIHAN</b><b>${rupiah(balance)}</b></div></section>
${stamp}
<footer class="footer"><div class="terms"><strong>Persyaratan &amp; Ketentuan</strong><b>PERHATIAN!</b>JOS tidak bertanggung jawab atas segala bentuk transaksi<br>atau pembayaran yang dilakukan di luar prosedur resmi<br>pemesanan dan pembayaran JOS.</div><div class="sign-wrap"><img class="sign" src="${signature}" alt="Cap dan tanda tangan Direktur PT JOS KARYA NUSANTARA"></div></footer>
</main><script>window.addEventListener('load',function(){const imgs=[...document.images];Promise.all(imgs.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r;}))).then(()=>setTimeout(()=>{window.focus();window.print();},350));});<\/script></body></html>`);
  w.document.close();
 }catch(error){console.error('Gagal membuat faktur JOS:',error);alert('Faktur belum dapat dibuka. Silakan coba kembali.');}
}