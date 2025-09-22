import { _decorator, Component, Node, Button,Animation, find, RichText, Sprite, FogInfo, Game } from 'cc';
import { CannonSystem } from './CannonSystem';
import { CameraTriggerController } from './CameraTriggerController'; // Убедись, что путь верный
import { ShipController } from './ShipController';                 // Убедись, что путь верный
import { SoundManager } from './SoundManager';
import super_html_playable from './super_html_playable';
import { UniformMovement } from './UniformMovement';

const { ccclass, property } = _decorator;

export enum GameMode {
    SHIP_CONTROL,
    CANNON_MODE
}

@ccclass('GameManager')
export class GameManager extends Component {
    public static Instance: GameManager | null = null;

    private _currentMode: GameMode = GameMode.SHIP_CONTROL;
    private _cannonSystem: CannonSystem | null = null;
    private RedAmin : boolean = false;
    public EndGame : boolean = false;
    public FlagPosCamera : boolean = false;
    public FlagTutor : boolean = false;
    @property({ type: Node })
    fireNode: Node | null = null;

    @property({ type: Animation })
    Fail: Animation | null = null;

    @property({ type: Animation })
    Red: Animation | null = null;

    @property({ type: Sprite })
    Hp: Sprite | null = null;

    // Ссылки на узлы, где висят контроллеры
    @property({ type: Node })
    cameraControllerNode: Node | null = null; // Узел с CameraTriggerController

    @property({ type: Node })
    shipControllerNode: Node | null = null;   // Узел с ShipController
    
    @property({ type: UniformMovement })
    uniformMovement: UniformMovement | null = null;
    
    @property({ type: Node })
    inst: Node | null = null;
    
    onLoad() {
        if (GameManager.Instance === null) {
            GameManager.Instance = this;
        } else {
            this.destroy();
            return;
        }

        // Скрываем кнопки в начале
        if (this.fireNode) this.fireNode.active = false;
        super_html_playable.set_app_store_url("https://apps.apple.com/ee/app/force-of-warships-modern-war/id1609068907?uo=4&mt=8");
        super_html_playable.set_google_play_url("https://play.google.com/store/apps/details?id=com.extremedevelopers.forceofwarships&hl=en");
        // Убеждаемся, что скрипты изначально в правильном состоянии
        //this.updateModeState();
    }
    public ClickStore(){
        super_html_playable.download();
        super_html_playable.game_end();
    }
    get currentMode(): GameMode {
        return this._currentMode;
    }

    switchToCannonMode() {
        SoundManager.instance.stopShipLoop();
        this._currentMode = GameMode.CANNON_MODE;
        this.uniformMovement.stopMovement();
        this.updateModeState();
    }

    switchToShipControl() {
        SoundManager.instance.playShipLoop();
        this._currentMode = GameMode.SHIP_CONTROL;
        GameManager.Instance.FlagPosCamera = true;
        this.updateModeState();
        this.shipControllerNode.getComponent(Animation).stop();
    }
    switchToEnd() {
        GameManager.Instance.uniformMovement.stopMovement();
        SoundManager.instance.stopShipLoop();   
        this.EndGame = true;
        const shipController = this.shipControllerNode?.getComponent(ShipController);
        const cameraController = this.cameraControllerNode?.getComponent(CameraTriggerController);
        shipController.enabled = false;
        cameraController.deactivateCameraMode();
        this.scheduleOnce(()=>{
            super_html_playable.download();
            super_html_playable.game_end();},1.5);
    }
    registerCannonSystem(system: CannonSystem) {
        this._cannonSystem = system;
    }
    FailShip(){
        if(!this.RedAmin){
            this.RedAmin = true;
            this.Hp.fillRange-=0.05;
            GameManager.Instance.uniformMovement.stopMovement();
            if(this.Hp.fillRange <= 0) {GameManager.Instance.switchToEnd(); this.Fail.play(); this.inst.active=false; 
                SoundManager.instance.playFail();
                this.scheduleOnce(()=>{SoundManager.instance.playPachote();},0.5);
            }
            this.Red.play();
            this.scheduleOnce(()=>{this.RedAmin = false;
            GameManager.Instance.uniformMovement.startMovement();},0.3);
        }
    }
    private updateModeState() {
        const isCannonMode = this._currentMode === GameMode.CANNON_MODE;

        // Активируем/деактивируем кнопки
        if (this.fireNode) this.fireNode.active = isCannonMode;

        // Получаем компоненты
        const cameraController = this.cameraControllerNode?.getComponent(CameraTriggerController);
        const shipController = this.shipControllerNode?.getComponent(ShipController);

        if (cameraController) {
            cameraController.enabled = isCannonMode; // Включаем в режиме пушки
        }

        if (shipController) {
            shipController.enabled = !isCannonMode; // Включаем в режиме корабля
        }
    }

    onFireButtonClicked() {
        if (this._currentMode === GameMode.CANNON_MODE && this._cannonSystem) {
            this._cannonSystem.fire();
        }
    }
}