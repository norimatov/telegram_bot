import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Car } from './car.entity';
import { User } from './user.entity';
import { Lead } from './lead.entity';

@Entity('insurances')
export class CarInsurance {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Car)
  @JoinColumn({ name: 'car_id' })
  car: Car;

  @Column({ 
    name: 'car_id',
    type: 'int'  // type qo'shildi
  })
  carId: number;

  @Column({ 
    name: 'policy_number', 
    nullable: true, 
    unique: true,
    type: 'varchar',  // type qo'shildi
    length: 50        // length qo'shildi
  })
  policyNumber: string;

  @Column({ 
    name: 'start_date', 
    type: 'date' 
  })
  startDate: Date;

  @Column({ 
    name: 'end_date', 
    type: 'date' 
  })
  endDate: Date;

  @Column({ 
    name: 'insurance_type', 
    default: 'standard',
    type: 'varchar',  // type qo'shildi
    length: 50        // length qo'shildi
  })
  insuranceType: string;

  @Column({ 
    type: 'decimal', 
    precision: 12, 
    scale: 2, 
    nullable: true 
  })
  amount: number;

  @Column({ 
    name: 'status',
    type: 'enum', 
    enum: ['active', 'expired', 'cancelled', 'renewed'],
    default: 'active',
    enumName: 'insurance_status_enum'  // enumName qo'shildi
  })
  status: string;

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

  @OneToMany(() => Lead, lead => lead.insurance)
  leads: Lead[];
}