// node prepare-reason.mjs ../brieai-backend/brie_model_lab/cloudflare_worker/src
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const sha={
  "brain.js": "9faafe807159fa95748b61dd84731e9909e181f971ba4c2b794983140c695d51",
  "brain0.js": "037886f7dfe93a45f287bda69156757fe42dadaca534e3ce5ed246b13b30b952",
  "brain1.js": "6253892545632078079de60ff3dd6d056d6e171ab4dab41e5a8f8807de98f96f",
  "brain2.js": "c263262b318045cc83702a8e035843c6929a2311e13fcbb03edd5a1b4afb9e63",
  "brain3.js": "a43c3435e02949e83f726bae78a43f7f7445670b081361d053681ea6b09f068a",
  "brain4.js": "c22e0b4467ea841dcbcc84f860f3bd87419b0124a0ef8682113899e35b3cdd43",
  "brain5.js": "1851172741cff4e32492d9de1e126b0bf84d84040b935833959fced45334e849",
  "brain6.js": "4dc4d3dc8d54ac5ae135449c5207d469814432924ad695b2f5cb055c2979bfeb"
};
for(const [file,digest] of Object.entries(sha)){
  const data=fs.readFileSync(process.argv[2]+'/'+file);
  if(createHash('sha256').update(data).digest('hex')!==digest)throw Error('Reason 1 checkpoint mismatch: '+file);
  fs.writeFileSync('web/'+file,data);
}
