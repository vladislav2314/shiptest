import { _decorator, Component, RigidBody, Vec3, Collider, ITriggerEvent, PhysicsSystem, Animation } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('CannonBall')
export class CannonBall extends Component {    
    
    onLoad() {
        const collider = this.getComponent(Collider);
        if (collider) {
            collider.on('onTriggerEnter', this.onTrigger, this);
        }
    }
    
    private onTrigger(event: ITriggerEvent) {
        console.log(event.otherCollider.node.name);
        if(event.otherCollider.node.name =="Enamy_Opt"){
            this.node.active= false;
            event.otherCollider.node.parent.getComponent(Animation).stop();
            event.otherCollider.node.parent.getChildByName("ParticleShootDust").active = true;
            event.otherCollider.getComponent(Animation).play();
            this.scheduleOnce(()=>{
                console.log("56");
            event.otherCollider.node.active = false;
            GameManager.Instance.switchToShipControl();
            GameManager.Instance.uniformMovement.useSecondaryWaypoints();
            GameManager.Instance.uniformMovement.startMovement();
            },1.5);
        }

    }

}