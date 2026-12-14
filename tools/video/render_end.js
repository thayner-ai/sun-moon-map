// node render.js A B out.mp4 : renders seconds [A,B) at 30 fps, piping JPEG frames to ffmpeg
const {chromium}=require('playwright');const {spawn}=require('child_process');
const [A,B,out]=[+process.argv[2],+process.argv[3],process.argv[4]];
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('http://localhost:8780/endcard.html');await p.evaluate(()=>window.ready);
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30',out+'.part.mp4']);
const n=Math.round((B-A)*30);
for(let k=0;k<n;k++){const t=A+k/30;const d=await p.evaluate(t=>{frame(t);return document.getElementById('c').toDataURL('image/jpeg',0.92)},t);
  if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));await b.close();
if(code===0)require('fs').renameSync(out+'.part.mp4',out);console.log(out,code,n,'frames')})();
