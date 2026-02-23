import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Car } from './car.entity';
import { CarInsurance } from './insurance.entity';
import { User } from './user.entity';

@Entity('leads')
export class Lead {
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

  @ManyToOne(() => CarInsurance)
  @JoinColumn({ name: 'insurance_id' })
  insurance: CarInsurance;

  @Column({ 
    name: 'insurance_id',
    type: 'int'  // type qo'shildi
  })
  insuranceId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'operator_id' })
  operator: User;

  @Column({ 
    name: 'operator_id', 
    nullable: true,
    type: 'int'  // type qo'shildi
  })
  operatorId: number;

  @Column({ 
    name: 'lead_type', 
    type: 'enum', 
    enum: ['HOT', 'WARM', 'COLD'],
    enumName: 'lead_type_enum'  // enumName qo'shildi
  })
  leadType: string;

  @Column({ 
    name: 'status',
    type: 'enum', 
    enum: ['new', 'inProgress', 'closed', 'postponed', 'rejected'],
    default: 'new',
    enumName: 'lead_status_enum'  // enumName qo'shildi
  })
  status: string;

  @Column({ 
    name: 'days_remaining', 
    nullable: true,
    type: 'int'  // type qo'shildi
  })
  daysRemaining: number;

  @Column({ 
    type: 'text', 
    nullable: true 
  })
  notes: string;

  @Column({ 
    name: 'closed_at', 
    nullable: true,
    type: 'timestamp'  // type qo'shildi
  })
  closedAt: Date;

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
}