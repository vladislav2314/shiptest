import { _decorator, Component, Node, input, Input, EventTouch, Camera, Vec3, view, math, tween } from 'cc';
import { GameManager } from './GameManager';
import { UniformMovement } from './UniformMovement';
const { ccclass, property } = _decorator;

@ccclass('ShipController')
export class ShipController extends Component {
    // --- Визуальная модель ---
    @property({ type: Node })
    private shipModel: Node | null = null;

    // --- Настройки ---
    @property
    private turnSpeed: number = 2.0;
    @property
    private rollAngle: number = 15;
    @property
    private rollResponse: number = 3.0;
    @property
    private moveSpeed: number = 6.0;
    @property
    private driftResponse: number = 3.0;

    // --- Камера ---
    @property({ type: Camera })
    private gameCamera: Camera | null = null;

    @property({ type: Camera })
    cameraUI: Camera | null = null;

    // --- Доп. настройки ---
    @property
    private maxYawRate: number = 30;

    @property({ type: Node })
    private Tutor: Node | null = null;

    @property
    private maxCameraDistance: number = 18.0;

    // === Настройки камеры ===
    @property
    private cameraFixedZ: number = -5.0; // Фиксированная Z-позиция камеры
    @property
    private cameraFixedY: number = 2.47; // Фиксированная высота

    @property
    private cameraFollowSpeed: number = 5.0; // Скорость плавного следования (чем выше — тем быстрее)

    // --- Внутренние переменные ---
    private isDragging = false;
    private dragStartX = 0;
    private targetModelYaw = 0;
    private targetModelYawSmooth = 0;
    private currentModelYaw = 0;
    private targetRoll = 0;
    private currentRoll = 0;
    private lateralVelocity: number = 0;
    private FlagTutor: boolean = true;
    private currentCameraDistance: number = 18.0;

    // Фиксированное вращение камеры
    private readonly fixedCameraRotation = new Vec3(-21.504998, 180, 0);

    start() {
        if (!this.gameCamera) {
            this.gameCamera = this.node.scene.getComponentInChildren(Camera);
        }
        if (!this.shipModel) {
            console.warn("ShipModel not assigned. Using root node.");
            this.shipModel = this.node;
        }
        this.currentCameraDistance = this.maxCameraDistance;

        // Устанавливаем начальную позицию камеры: X будет обновляться, но Z и Y — фиксированные
        if (this.gameCamera) {
            const initX = this.node.position.x;
            this.gameCamera.node.setPosition(new Vec3(initX, this.cameraFixedY, this.cameraFixedZ));
            this.gameCamera.node.eulerAngles = this.fixedCameraRotation;
        }
    }

    onLoad() {
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    }

    onDestroy() {
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    }

    private onTouchStart(event: EventTouch) {
        if (GameManager.Instance.FlagTutor && this.FlagTutor && this.Tutor && this.Tutor.active) {
            this.FlagTutor = false;
            this.Tutor.active = false;
            if (this.cameraUI) this.cameraUI.node.active = false;
            this.gameCamera.getComponent(UniformMovement).startMovement();
        }
        this.isDragging = true;
        this.dragStartX = event.getLocationX();
    }

    private onTouchMove(event: EventTouch) {
        if (GameManager.Instance.FlagTutor && this.Tutor) {
            this.Tutor.active = false;
            if (this.cameraUI) this.cameraUI.node.active = false;
        }
        if (!this.isDragging) return;
        const x = event.getLocationX();
        const width = view.getVisibleSize().width;
        const deltaX = x - this.dragStartX;
        const ratio = deltaX / width;
        this.targetModelYaw = math.clamp(-ratio * 40, -40, 40);
    }

    private onTouchEnd() {
        this.isDragging = false;
    }

    update(deltaTime: number) {
        if (this.FlagTutor) return;

        const maxAllowedYaw = 15;

        // 1. Плавное изменение целевого поворота
        const maxDelta = this.maxYawRate * deltaTime;
        const diff = this.targetModelYaw - this.targetModelYawSmooth;
        const clampedDiff = math.clamp(diff, -maxDelta, maxDelta);
        this.targetModelYawSmooth += clampedDiff;

        // 2. Визуальный поворот модели
        this.currentModelYaw = math.lerp(
            this.currentModelYaw,
            this.targetModelYawSmooth,
            this.turnSpeed * deltaTime
        );
        this.currentModelYaw = math.clamp(this.currentModelYaw, -maxAllowedYaw, maxAllowedYaw);

        // 3. Расчет крена
        this.targetRoll = -this.currentModelYaw * (this.rollAngle / 15);
        this.currentRoll = math.lerp(this.currentRoll, this.targetRoll, this.rollResponse * deltaTime);

        // 4. Применение поворота модели
        if (this.shipModel) {
            this.shipModel.eulerAngles = new Vec3(0, this.currentModelYaw, this.currentRoll);
        }

        // 5. Поворот корневого узла
        this.node.eulerAngles = new Vec3(0, this.currentModelYaw, 0);

        // 6. Движение вперед
        const forward = this.node.forward.clone();
        forward.multiplyScalar(-this.moveSpeed * deltaTime);
        let newPos = this.node.position.clone();
        newPos.add(forward);

        // 7. Боковой дрифт
        const targetLateralVelocity = this.currentModelYaw * (this.moveSpeed / 30);
        this.lateralVelocity = math.lerp(this.lateralVelocity, targetLateralVelocity, this.driftResponse * deltaTime);
        const right = this.node.right.clone();
        right.multiplyScalar(this.lateralVelocity * deltaTime);
        newPos.add(right);

        this.node.setPosition(newPos);

        // 8. Обновление камеры — только X
        //this.updateCamera(deltaTime);
    }

    private updateCamera(deltaTime: number) {
        if (!this.gameCamera) return;

        const camNode = this.gameCamera.node;
        const shipX = this.node.position.x;
        const currentPos = camNode.position;

        // Целевая позиция: X корабля, но фиксированные Y и Z
        const targetPos = new Vec3(shipX, this.cameraFixedY, this.cameraFixedZ);

        // Плавное движение только по X (и если нужно — Y/Z тоже, но у нас они фиксированы)
        const t = Math.min(1, this.cameraFollowSpeed * deltaTime);
        const smoothPos = new Vec3();
        Vec3.lerp(smoothPos, currentPos, targetPos, t);

        camNode.setPosition(smoothPos);

        // Вращение НЕ меняем — оно фиксированное
        // (можно закомментировать, если установлено в start)
        // camNode.eulerAngles = this.fixedCameraRotation;
    }
}