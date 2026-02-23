import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { User } from './user.entity';
import { CarInsurance } from './insurance.entity';
import { Lead } from './lead.entity';

@Entity('cars')
export class Car {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ 
    name: 'plate_number', 
    unique: true,
    type: 'varchar',  // type qo'shildi
    length: 20        // length qo'shildi
  })
  plateNumber: string;

  @Column({ 
    name: 'owner_phone',
    type: 'varchar',  // type qo'shildi
    length: 20        // length qo'shildi
  })
  ownerPhone: string;

  @Column({ 
    name: 'owner_name', 
    nullable: true,
    type: 'varchar',  // type qo'shildi
    length: 100       // length qo'shildi
  })
  ownerName: string;

  @Column({ 
    nullable: true,
    type: 'varchar',  // type qo'shildi
    length: 50        // length qo'shildi
  })
  brand: string;

  @Column({ 
    nullable: true,
    type: 'varchar',  // type qo'shildi
    length: 50        // length qo'shildi
  })
  model: string;

  @Column({ 
    nullable: true,
    type: 'int'  // type qo'shildi
  })
  year: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ 
    name: 'created_by_id',
    type: 'int'  // type qo'shildi
  })
  createdById: number;

  @CreateDateColumn({ 
    name: 'created_at',
    type: 'timestamp'  // type qo'shildi
  })
  createdAt: Date;

  @UpdateDateColumn({ 
    name: 'updated_at',
    type: 'timestamp'  // type qo'shildi
  })
  updatedAt: Date;

  @OneToMany(() => CarInsurance, insurance => insurance.car)
  insurances: CarInsurance[];

  @OneToMany(() => Lead, lead => lead.car)
  leads: Lead[];
}