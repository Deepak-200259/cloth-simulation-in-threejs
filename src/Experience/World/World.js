import Experience from "../Experience.js";
import Cloth from "./Cloth.js";
import Environment from "./Environment.js";
import Floor from "./Floor.js";
import Fox from "./Fox.js";
import PBDCloth from "./PBDCloth.js";

export default class World {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.resources = this.experience.resources;

    // Wait for resources
    this.resources.on("ready", () => {
      // Setup
      // this.floor = new Floor()
      // this.fox = new Fox()
      this.cloth = new Cloth();
    //   this.pbdCloth = new PBDCloth(this.experience.scene, 20, 20, 2);
      this.environment = new Environment();
    });
  }

  update() {
    // if (this.pbdCloth) this.pbdCloth.update(this.experience.time.current);
    if (this.fox) this.fox.update();
    if (this.cloth) this.cloth.update();
  }
}
