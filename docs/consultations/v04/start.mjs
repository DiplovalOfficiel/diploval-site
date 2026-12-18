import {mountQuestionnaire} from "/assets/consultation-essai.mjs";
import {mountSubmission,mountWithdrawal} from "./citizen-form-controls.mjs";
const release=JSON.parse(document.querySelector("#release").textContent);
const root=document.querySelector("#citizen");
const config=root?JSON.parse(root.querySelector("#mp-config").textContent):release;
const fillWithdrawal=mountWithdrawal(document.querySelector("#retrait"),{config,release});
if(root)mountQuestionnaire(root,(stage,options)=>mountSubmission(stage,{...options,release,onReceipt:fillWithdrawal}));
