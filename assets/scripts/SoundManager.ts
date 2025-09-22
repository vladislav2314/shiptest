import { _decorator, Component, AudioSource, AudioClip, director, Button, Sprite, SpriteFrame } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('SoundManager')
export class SoundManager extends Component {
    private static _instance: SoundManager = null;

    // Основная фоновая музыка
    @property({ type: AudioClip })
    public background: AudioClip = null;

    // Дополнительный циклический звук (например, шум корабля)
    @property({ type: AudioClip })
    public ship: AudioClip = null; // ship.mp3

    // SFX
    @property({ type: AudioClip })
    public bell: AudioClip = null;
    @property({ type: AudioClip })
    public fire: AudioClip = null;
    @property({ type: AudioClip })
    public rockDamage: AudioClip = null;
    @property({ type: AudioClip })
    public FireShip: AudioClip = null;
    @property({ type: AudioClip })
    public Fail: AudioClip = null;
    @property({ type: AudioClip })
    public Pachote: AudioClip = null;

    // UI
    @property({ type: Button })
    private soundButton: Button = null;

    @property({ type: Sprite })
    private soundButtonSp: Sprite = null;

    @property({ type: SpriteFrame })
    private soundOnSprite: SpriteFrame = null;

    @property({ type: SpriteFrame })
    private soundOffSprite: SpriteFrame = null;

    // Аудиоисточники
    private _bgMusicSource: AudioSource = null;
    private _shipSource: AudioSource = null; // Только для ship (looped)
    private _sfxSources: AudioSource[] = [];
    private _sfxIndex: number = 0;

    // Состояния
    private _isSoundEnabled: boolean = true;
    private _isShipPlaying: boolean = false; // Флаг: хочет ли система, чтобы ship играл

    onLoad() {
        if (SoundManager._instance) {
            this.node.destroy();
            return;
        }
        SoundManager._instance = this;
        director.addPersistRootNode(this.node);

        this.initAudioSources();
        this.initSoundButton();
        SoundManager.instance.playBackgroundMusic();
    }

    private initAudioSources() {
        // Основная фоновая музыка
        this._bgMusicSource = this.addComponent(AudioSource);
        this._bgMusicSource.loop = true;
        this._bgMusicSource.volume = 0.3;

        // Отдельный источник для ship (доп. фон)
        this._shipSource = this.addComponent(AudioSource);
        this._shipSource.loop = true;
        this._shipSource.volume = 0.5; // Настраивай под нужды

        // Источники для SFX
        for (let i = 0; i < 5; i++) {
            const source = this.addComponent(AudioSource);
            source.volume = 1;
            this._sfxSources.push(source);
        }
    }

    private initSoundButton() {
        if (!this.soundButton) return;
        this.soundButton.node.on(Button.EventType.CLICK, this.toggleSound, this);
        this.updateSoundButtonSprite();
    }

    private updateSoundButtonSprite() {
        if (this.soundButtonSp) {
            this.soundButtonSp.spriteFrame = this._isSoundEnabled ? this.soundOnSprite : this.soundOffSprite;
        }
    }

    public toggleSound() {
        this._isSoundEnabled = !this._isSoundEnabled;
        this.updateSoundButtonSprite();

        const musicVolume = this._isSoundEnabled ? 0.3 : 0;
        const sfxVolume = this._isSoundEnabled ? 1.0 : 0;

        // Основная музыка
        if (this._bgMusicSource.clip) {
            this._bgMusicSource.volume = musicVolume;
        }

        // Ship — если он должен играть, меняем громкость, но не останавливаем
        if (this._isShipPlaying) {
            this._shipSource.volume = this._isSoundEnabled ? 0.5 : 0;
        } else {
            this._shipSource.stop(); // если не должен играть — убедимся, что выключен
        }

        // SFX
        this._sfxSources.forEach(source => {
            source.volume = sfxVolume;
        });
    }

    // ===== УПРАВЛЕНИЕ ОСНОВНОЙ МУЗЫКОЙ =====
    public playBackgroundMusic() {
        if (!this.background || !this._bgMusicSource) return;

        this._bgMusicSource.stop();
        this._bgMusicSource.clip = this.background;
        this._bgMusicSource.volume = this._isSoundEnabled ? 0.3 : 0;
        this._bgMusicSource.play();
    }

    public stopBackgroundMusic() {
        this._bgMusicSource.stop();
    }

    // ===== УПРАВЛЕНИЕ ДОПОЛНИТЕЛЬНЫМ ЦИКЛИЧЕСКИМ ЗВУКОМ (SHIP) =====
    public playShipLoop() {
        if (!this.ship || !this._shipSource) return;

        this._isShipPlaying = true;
        this._shipSource.clip = this.ship;

        // Воспроизводим только если звук включён
        if (this._isSoundEnabled) {
            this._shipSource.volume = 0.5;
            this._shipSource.play();
        }
    }

    public stopShipLoop() {
        this._isShipPlaying = false;
        this._shipSource.stop();
    }

    // ===== SFX =====
    public playBell() { this.playSFX(this.bell); }
    public playFire() { this.playSFX(this.fire); }
    public playRockDamage() { this.playSFX(this.rockDamage); }
    public playFireShip() { this.playSFX(this.FireShip); }
    public playFail() { this.playSFX(this.Fail); }
    public playPachote() { this.playSFX(this.Pachote); }

    private playSFX(clip: AudioClip, volume: number = 1.0) {
        if (!clip || !this._isSoundEnabled) return;

        const source = this._sfxSources[this._sfxIndex];
        this._sfxIndex = (this._sfxIndex + 1) % this._sfxSources.length;

        source.stop();
        source.clip = clip;
        source.volume = volume;
        source.play();
    }

    // ===== Статический доступ =====
    public static get instance(): SoundManager {
        return SoundManager._instance;
    }
}