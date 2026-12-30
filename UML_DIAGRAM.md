# UML Class Diagram & Architecture

```mermaid
classDiagram
    class Character {
        <<abstract>>
        #String name
        #int maxHp
        #int currentHp
        #int maxMp
        #int currentMp
        #int baseAttack
        #int defense
        #int speed
        #boolean alive
        +calculateAttackDamage()* int
        +takeDamage(int damage) void
        +heal(int amount) void
        +restoreMp(int amount) void
        +consumeMp(int cost) boolean
    }

    class Hero {
        -HeroClass heroClass
        -int level
        -int exp
        -int nextLevelExp
        -List~CosmicStone~ collectedStones
        +calculateAttackDamage() int
        +castSpecialSkill() int
        +gainExp(int amount) void
        +addStone(CosmicStone stone) void
    }

    class Enemy {
        -int expReward
        -CosmicStone guardedStone
        -boolean isBoss
        +calculateAttackDamage() int
        +getGuardedStone() CosmicStone
        +isBoss() boolean
    }

    class CosmicStone {
        -CosmicStoneType type
        -String guardianRealm
        -boolean acquired
        +getType() CosmicStoneType
        +isAcquired() boolean
        +setAcquired(boolean) void
    }

    class CosmicStoneType {
        <<enumeration>>
        POWER
        SPACE
        REALITY
        TIME
        MIND
    }

    class HeroClass {
        <<enumeration>>
        WARRIOR
        MAGE
        ASSASSIN
    }

    class Item {
        -String name
        -ItemType type
        -int recoveryValue
        +applyTo(Hero hero) void
    }

    class Inventory {
        -Map~Item, Integer~ items
        +addItem(Item item, int count) void
        +useItem(Item item, Hero hero) boolean
    }

    class BattleEngine {
        +executeHeroBasicAttack(Hero, Enemy) int
        +executeHeroSpecialSkill(Hero, Enemy) int
        +executeEnemyAttack(Enemy, Hero) int
        +attemptFlee(Hero, Enemy) boolean
    }

    class RealmService {
        -List~Realm~ realms
        +getRealms() List~Realm~
        +getRealm(int id) Realm
    }

    class GameEngine {
        -Scanner scanner
        -RealmService realmService
        -BattleEngine battleEngine
        -Hero hero
        -Inventory inventory
        +start() void
    }

    Character <|-- Hero
    Character <|-- Enemy
    Hero --> HeroClass
    Hero *-- CosmicStone
    Enemy --> CosmicStone
    CosmicStone --> CosmicStoneType
    Inventory o-- Item
    GameEngine --> Hero
    GameEngine --> BattleEngine
    GameEngine --> RealmService
    GameEngine --> Inventory
```
