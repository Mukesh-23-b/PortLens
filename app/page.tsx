'use client'
import {useEffect} from 'react'
import markup from './markup'
export default function Page(){
 useEffect(()=>{if(!document.getElementById('terminal-script')){const script=document.createElement('script');script.id='terminal-script';script.type='module';script.src='/app.js';document.body.appendChild(script)}},[])
 return <div dangerouslySetInnerHTML={{__html:markup}}/>
}
