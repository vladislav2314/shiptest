import { _decorator, Component, Collider, ITriggerEvent, Node, Vec3, tween, v3 } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('CollisionHandler')
export class CollisionHandler extends Component {

    @property({ tooltip: "Сила толчка камеры" })
    cameraPushForce: number = 2.0;

    @property({ tooltip: "Длительность анимации толчка" })
    animationDuration: number = 0.8;

    @property({ type: [String], tooltip: "Объекты с этими именами будут обрабатываться" })
    targetTags: string[] = ["SM_Cliff10_A_-001", "SM_Cliff03_B_-001", "SM_Cliff10_B_-001", "SM_Cliff05_B_-001", "SM_Cliff05_A_-010", "SM_Cliff07_B_-003"];

    @property({ type: Node, tooltip: "Нод корабля (Main_Ship)" })
    shipNode: Node = null;

    private isCameraAnimating: boolean = false;

    start() {
        const collider = this.getComponent(Collider);
        if (!collider) {
            console.error('Collider component not found!');
            return;
        }

        // Если нод корабля не назначен, ищем его автоматически
        if (!this.shipNode) {
            this.shipNode = this.node.getChildByName("Main_Ship");
            if (!this.shipNode) {
                console.error('Ship node not found!');
                return;
            }
        }

        collider.on('onTriggerEnter', this.onTriggerEnter, this);
    }

    private onTriggerEnter(event: ITriggerEvent) {
        const otherCollider = event.otherCollider;
        if (!otherCollider) return;

        const otherNode = otherCollider.node;
        
        // Проверяем тег объекта
        if (this.targetTags.length > 0) {
            let hasValidTag = false;
            for (let i = 0; i < this.targetTags.length; i++) {
                if (this.targetTags[i] === otherNode.name) {
                    hasValidTag = true;
                    break;
                }
            }
            if (!hasValidTag) return;
        }

        // Если камера уже в анимации, пропускаем
        if (this.isCameraAnimating) return;

        // Определяем сторону столкновения относительно КОРАБЛЯ
        const side = this.getCollisionSide(otherNode);
        console.log(`Столкновение с ${otherNode.name} с ${side} стороны корабля`);

        // Запускаем анимацию толчка КАМЕРЫ
        this.playCameraPushAnimation(side);
        
        // Отключаем объект с которым столкнулись
        //otherNode.active = false;
    }

    private getCollisionSide(otherNode: Node): 'left' | 'right' {
        if (!this.shipNode) return 'right';
        
        const shipWorldPos = this.shipNode.worldPosition;
        const objectWorldPos = otherNode.worldPosition;
        
        // Вектор от корабля к объекту
        const direction = new Vec3();
        Vec3.subtract(direction, objectWorldPos, shipWorldPos);
        
        // Преобразуем в локальные координаты корабля
        const localDirection = new Vec3();
        this.shipNode.inverseTransformPoint(localDirection, direction);
        Vec3.normalize(localDirection, localDirection);
        
        // Определяем сторону только по X относительно корабля
        return localDirection.x > 0 ? 'right' : 'left';
    }

    private playCameraPushAnimation(side: 'left' | 'right') {
        this.isCameraAnimating = true;
        
        const cameraNode = this.node; // Камера - это текущий нод
        const startPos = cameraNode.position.clone();
        let pushDirection = new Vec3();
        
        // Определяем направление толчка для КАМЕРЫ
        if (side === 'left') {
            // Если гора слева - толкаем камеру вправо
            pushDirection.set(this.cameraPushForce, 0, 0);
        } else {
            // Если гора справа - толкаем камеру влево
            pushDirection.set(-this.cameraPushForce, 0, 0);
        }

        // Анимация толчка камеры (без возврата)
        tween(cameraNode)
            .to(this.animationDuration, { 
                position: v3(
                    startPos.x + pushDirection.x,
                    startPos.y + pushDirection.y,
                    startPos.z + pushDirection.z
                )
            }, {
                easing: 'sineOut'
            })
            .call(() => {
                this.isCameraAnimating = false;
                this.scheduleOnce(()=>{
                GameManager.Instance.FlagPosCamera = true;},2);
            })
            .start();
    }

    onDestroy() {
        const collider = this.getComponent(Collider);
        if (collider) {
            collider.off('onTriggerEnter', this.onTriggerEnter, this);
        }
    }
}