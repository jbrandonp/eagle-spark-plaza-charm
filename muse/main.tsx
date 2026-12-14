import {createRoot} from "react-dom/client"
import {AbyssGame} from "../src/components/abyss-game"
import "../src/styles.css"
import "./space.css"
const root=document.getElementById("root")
if(!root)throw new Error("Missing game root")
createRoot(root).render(<AbyssGame/>)
