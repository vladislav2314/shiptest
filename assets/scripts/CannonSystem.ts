import { _decorator, Component, Animation, instantiate, Vec3, RigidBody, Camera, Node, ParticleSystem, director } from 'cc';
import { GameManager } from './GameManager';
import { SoundManager } from './SoundManager';

const { ccclass, property } = _decorator;

@ccclass('CannonSystem')
export class CannonSystem extends Component {


    
    @property({ type: Node })
    Torbeta: Node | null = null;
    @property({ type: Animation })
    FireAnim: Animation | null = null;
    @property
    fireRate: number = 0.3; // Выстрелы в секунду

    private _fireTimer: number = 0;

    onLoad() {
        if (GameManager.Instance) {
            GameManager.Instance.registerCannonSystem(this);
        }

    }

    update(deltaTime: number) {
        this._fireTimer += deltaTime;
    }

    fire() {
        if (this._fireTimer < this.fireRate) return;
        this.Torbeta.active = true;
        this.FireAnim.play();
        SoundManager.instance.playFireShip();
        this._fireTimer = 0;
    }

  
}