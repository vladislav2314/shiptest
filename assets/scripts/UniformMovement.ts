import { _decorator, Component, Vec3, v3, Node, Quat, quat } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('UniformMovement')
export class UniformMovement extends Component {
    // Основной массив точек для движения (X, Y, Z)
    private waypoints: Vec3[] = [
        v3(-0.3, 2.5, -8.7),   // [0] X:-0.3, Y:2.5, Z:-8.7
        v3(-0.3, 2.5, -1.1),   // [1] X:-0.3, Y:2.5, Z:-1.1
        v3(0.8, 2.5, 1.1),     // [2] X:0.8, Y:2.5, Z:1.1
        v3(0.6, 2.5, 2.2),     // [3] X:0.6, Y:2.5, Z:2.2
        v3(-0.8, 2.5, 3.5),    // [4] X:-0.8, Y:2.5, Z:3.5
        v3(-0.9, 2.5, 7.5),    // [5] X:-0.9, Y:2.5, Z:7.5
        v3(0.5, 2.5, 12),      // [6] X:0.5, Y:2.5, Z:12
        v3(0.3, 2.5, 14),      // [7] X:0.3, Y:2.5, Z:14
        v3(-0.6, 2.5, 17.1),   // [8] X:-0.6, Y:2.5, Z:17.1
        v3(-0.6, 2.5, 36.2)    // [9] X:-0.6, Y:2.5, Z:36.2
    ];

    // Дополнительный набор точек
    private secondaryWaypoints: Vec3[] = [
        v3(-5.7, 2.5, 37.05),  // X:-5.7, Y:2.5, Z:37.05
        v3(-3.1, 2.5, 44.3),   // X:-3.1, Y:2.5, Z:44.3
        v3(-0.8, 2.5, 49.82),  // X:-0.8, Y:2.5, Z:49.82
        v3(-0.9, 2.5, 54.5),   // X:-0.9, Y:2.5, Z:54.5
        v3(0.82, 2.5, 57.40),  // X:0.82, Y:2.5, Z:57.40
        v3(0.82, 2.5, 75.5)    // X:0.82, Y:2.5, Z:75.5
    ];

    @property({ type: Number, tooltip: 'Скорость движения (единиц в секунду)' })
    public speed: number = 5;

    @property({ type: Node, tooltip: 'Объект, к которому привязано движение' })
    public targetObject: Node = null;

    @property({ type: Node, tooltip: 'Камера, которую нужно поворачивать' })
    public cameraNode: Node = null;

    @property({ type: Boolean, tooltip: 'Синхронизировать движение с целевым объектом' })
    public syncWithTarget: boolean = false;

    @property({ type: Boolean, tooltip: 'Поворачивать камеру при использовании дополнительных точек' })
    public rotateCameraOnSecondary: boolean = true;

    private currentPointIndex: number = 0;
    private progress: number = 0;
    private isMoving: boolean = false;
    private segmentDurations: number[] = [];
    private targetMovement: UniformMovement = null;
    private currentWaypoints: Vec3[] = [];
    private originalCameraRotation: Quat = quat();

    start() {
        // Используем основные waypoints по умолчанию
        this.currentWaypoints = this.waypoints;
        this.calculatePathData();
        
        // Начинаем с первой точки
        if (this.currentWaypoints.length > 0) {
            this.node.setPosition(this.currentWaypoints[0]);
        }
        
        // Если указан целевой объект, получаем его компонент движения
        if (this.targetObject) {
            this.targetMovement = this.targetObject.getComponent(UniformMovement);
        }
        
        // Сохраняем оригинальное вращение камеры
        if (this.cameraNode) {
            this.originalCameraRotation = this.cameraNode.rotation.clone();
        }
    }

    // Вычисляем данные пути: длительности для каждого сегмента
    private calculatePathData() {
        this.segmentDurations = [];

        for (let i = 0; i < this.currentWaypoints.length - 1; i++) {
            const distance = Vec3.distance(this.currentWaypoints[i], this.currentWaypoints[i + 1]);
            const duration = distance / this.speed;
            this.segmentDurations.push(duration);
        }
    }

    update(deltaTime: number) {
        if (this.syncWithTarget && this.targetMovement) {
            // Синхронизируем движение с целевым объектом
            this.syncWithTargetMovement();
        } else if (!this.isMoving || this.currentPointIndex >= this.currentWaypoints.length - 1) {
            return;
        } else {
            // Увеличиваем прогресс с учетом времени
            this.progress += deltaTime / this.segmentDurations[this.currentPointIndex];
        }

        this.updatePosition();
    }

    // Обновление позиции на основе текущего прогресса
    private updatePosition() {
        if (this.currentPointIndex >= this.currentWaypoints.length - 1) {
            // Достигли конечной точки
            this.node.setPosition(this.currentWaypoints[this.currentWaypoints.length - 1]);
            this.isMoving = false;
            return;
        }

        // Интерполируем позицию между текущей и следующей точкой
        const currentPos = this.currentWaypoints[this.currentPointIndex];
        const nextPos = this.currentWaypoints[this.currentPointIndex + 1];
        
        const newPosition = new Vec3();
        Vec3.lerp(newPosition, currentPos, nextPos, this.progress);
        this.node.setPosition(newPosition);

        // Проверяем, нужно ли перейти к следующему сегменту
        if (this.progress >= 1) {
            this.progress = 0;
            this.currentPointIndex++;
        }
    }

    // Синхронизация движения с целевым объектом
    private syncWithTargetMovement() {
        if (!this.targetMovement) return;
        
        // Копируем прогресс и индекс точки из целевого объекта
        this.currentPointIndex = this.targetMovement.currentPointIndex;
        this.progress = this.targetMovement.progress;
        this.isMoving = this.targetMovement.isMoving;
    }

    // Метод для установки новых waypoints
    public setNewWaypoints(newWaypoints: Vec3[], resetProgress: boolean = true) {
        this.currentWaypoints = newWaypoints;
        
        if (resetProgress) {
            this.currentPointIndex = 0;
            this.progress = 0;
            
            if (this.currentWaypoints.length > 0) {
                this.node.setPosition(this.currentWaypoints[0]);
            }
        }
        
        this.calculatePathData();
    }

    // Метод для использования дополнительных waypoints
    public useSecondaryWaypoints(resetProgress: boolean = true) {
        this.setNewWaypoints(this.secondaryWaypoints, resetProgress);
        
        // Поворачиваем камеру, если нужно
        if (this.rotateCameraOnSecondary && this.cameraNode) {
            const newRotation = Quat.fromEuler(new Quat(), -21.504999, -180, 0);
            this.cameraNode.setRotation(newRotation);
        }
    }

    // Метод для использования основных waypoints
    public usePrimaryWaypoints(resetProgress: boolean = true) {
        this.setNewWaypoints(this.waypoints, resetProgress);
        
        // Возвращаем камеру в исходное положение, если нужно
        if (this.rotateCameraOnSecondary && this.cameraNode) {
            this.cameraNode.setRotation(this.originalCameraRotation);
        }
    }

    // Метод для установки кастомных waypoints
    public setCustomWaypoints(points: Vec3[], resetProgress: boolean = true) {
        this.setNewWaypoints(points, resetProgress);
    }

    // Метод для поворота камеры
    public rotateCamera(eulerAngles: Vec3) {
        if (this.cameraNode) {
            const newRotation = Quat.fromEuler(new Quat(), eulerAngles.x, eulerAngles.y, eulerAngles.z);
            this.cameraNode.setRotation(newRotation);
        }
    }

    // Метод для возврата камеры в исходное положение
    public resetCameraRotation() {
        if (this.cameraNode) {
            this.cameraNode.setRotation(this.originalCameraRotation);
        }
    }

    // Метод для запуска движения
    public startMovement() {
        this.isMoving = true;
    }

    // Метод для остановки движения
    public stopMovement() {
        this.isMoving = false;
    }

    // Метод для сброса движения к началу
    public resetMovement() {
        this.currentPointIndex = 0;
        this.progress = 0;
        if (this.currentWaypoints.length > 0) {
            this.node.setPosition(this.currentWaypoints[0]);
        }
        this.isMoving = false;
    }

    // Метод для изменения скорости
    public setMovementSpeed(newSpeed: number) {
        this.speed = newSpeed;
        this.calculatePathData();
    }

    // Метод для установки целевого объекта для синхронизации
    public setTargetObject(target: Node) {
        this.targetObject = target;
        if (this.targetObject) {
            this.targetMovement = this.targetObject.getComponent(UniformMovement);
        }
    }

    // Метод для включения/выключения синхронизации
    public setSyncWithTarget(sync: boolean) {
        this.syncWithTarget = sync;
    }

    // Метод для установки камеры
    public setCamera(cameraNode: Node) {
        this.cameraNode = cameraNode;
        if (this.cameraNode) {
            this.originalCameraRotation = this.cameraNode.rotation.clone();
        }
    }

    // Геттер для получения текущего прогресса (0-1)
    public getProgress(): number {
        if (this.currentPointIndex >= this.currentWaypoints.length - 1) {
            return 1;
        }
        
        let totalTime = 0;
        let currentSegmentTime = this.progress * this.segmentDurations[this.currentPointIndex];
        
        for (let i = 0; i < this.currentPointIndex; i++) {
            totalTime += this.segmentDurations[i];
        }
        
        totalTime += currentSegmentTime;
        
        const totalDuration = this.getTotalDuration();
        return totalTime / totalDuration;
    }

    // Расчет общего времени пути
    private getTotalDuration(): number {
        return this.segmentDurations.reduce((sum, duration) => sum + duration, 0);
    }
}